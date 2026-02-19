import * as fs from 'fs';
import * as path from 'path';
import { IptvService, XtreamVodStream, XtreamSeries, XtreamEpisode } from './iptv';

export interface StrmOptions {
    outputDir: string;
    source: {
        type: 'xtream';
        host: string;
        username: string;
        password: string;
    } | {
        type: 'm3u';
        path: string;
    };
    selectedCategories: {
        type: 'vod' | 'series';
        id: string;
        name: string;
    }[];
}

export interface StrmProgress {
    total: number;
    current: number;
    currentName: string;
    type: 'vod' | 'series';
}

export interface StrmReport {
    created: number;
    errors: number;
    skipped: number;
    details: string[];
}

export class StrmService {
    private static logPrefix = '[StrmService]';
    private static log(...args: unknown[]) { console.log(this.logPrefix, ...args); }
    private static error(...args: unknown[]) { console.error(this.logPrefix, ...args); }

    private static regionCodes = new Set([
        'FR','EN','DE','ES','IT','PT','NL','RU','TR','AR','CN','JP','KR','PL','SE','NO','DK','FI','HU','RO'
    ]);

    private static providerTags = new Set(['ATV+','DSN+','NF']);

    private static stripRegionPrefix(name: string): string {
        let s = name.trim();
        let changed = true;
        while (changed) {
            changed = false;
            const bracket = s.match(/^\[((?:[A-Za-z0-9+]{2,10})(?:\s*[-|:._•–—]\s*(?:[A-Za-z0-9+]{2,10}))*)\]\s*/);
            if (bracket) {
                const tokens = bracket[1].split(/[-|:._•–—]\s*/).map(t => t.trim());
                if (tokens.some(t => this.regionCodes.has(t))) {
                    s = s.slice(bracket[0].length).trim();
                    changed = true;
                    continue;
                }
            }
            const group = s.match(/^((?:[A-Z0-9+]{2,10})(?:\s*[-|:._•–—]\s*(?:[A-Z0-9+]{2,10}))*)(?:\s+|[-|:._•–—]\s+)/);
            if (group) {
                const tokens = group[1].split(/[-|:._•–—]\s*/).map(t => t.trim());
                if (tokens.some(t => this.regionCodes.has(t))) {
                    s = s.slice(group[0].length).trim();
                    changed = true;
                    continue;
                }
            }
            const simpleDash = s.match(/^([A-Z]{2,3})\s*[-|:._•–—]\s+/);
            if (simpleDash && this.regionCodes.has(simpleDash[1])) {
                s = s.slice(simpleDash[0].length).trim();
                changed = true;
                continue;
            }
            const simpleSpace = s.match(/^([A-Z]{2,3})\s+/);
            if (simpleSpace && this.regionCodes.has(simpleSpace[1])) {
                s = s.slice(simpleSpace[0].length).trim();
                changed = true;
                continue;
            }
        }
        return s;
    }

    private static stripProviderTags(name: string): string {
        let s = name;
        for (const key of Array.from(this.providerTags)) {
            const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const re = new RegExp(`(?:^|[\\s\\-:._•–—])${escaped}(?=(?:[\\s\\-:._•–—]|$))`, 'gi');
            s = s.replace(re, ' ');
        }
        s = s.replace(/^(?:[\s\-:._•–—])+/g, '');
        s = s.replace(/(?:[\s\-:._•–—])+$/g, '');
        s = s.replace(/\s{2,}/g, ' ').trim();
        return s;
    }

    private static normalizeTitle(name: string): string {
        return this.sanitizeFilename(this.stripProviderTags(this.stripRegionPrefix(name)));
    }

    private static sanitizeFilename(name: string): string {
        return name.replace(/[<>:"/\\|?*]/g, '').trim();
    }

    private static async ensureDir(dirPath: string) {
        if (!fs.existsSync(dirPath)) {
            await fs.promises.mkdir(dirPath, { recursive: true });
        }
    }

    static async generate(
        options: StrmOptions, 
        onProgress: (progress: StrmProgress) => void
    ): Promise<StrmReport> {
        const report: StrmReport = { created: 0, errors: 0, skipped: 0, details: [] };
        this.log('generate:start', { sourceType: options.source.type, outputDir: options.outputDir, categories: options.selectedCategories.map(c => ({ id: c.id, name: c.name, type: c.type })) });
        
        if (options.source.type === 'xtream') {
            await this.generateFromXtream(options, options.source, onProgress, report);
        } else {
            // M3U implementation pending
            report.details.push('M3U support not yet implemented');
            this.log('generate:m3u:pending');
        }

        this.log('generate:done', { created: report.created, errors: report.errors, skipped: report.skipped });
        return report;
    }

    private static async generateFromXtream(
        options: StrmOptions, 
        source: { host: string; username: string; password: string },
        onProgress: (progress: StrmProgress) => void,
        report: StrmReport
    ) {
        const vodCategories = options.selectedCategories.filter(c => c.type === 'vod');
        const seriesCategories = options.selectedCategories.filter(c => c.type === 'series');
        this.log('xtream:start', { vodCategories: vodCategories.length, seriesCategories: seriesCategories.length });

        // Process Movies
        for (const cat of vodCategories) {
            try {
                const streams = await IptvService.getVodStreams(source.host, source.username, source.password, cat.id);
                const categoryDir = path.join(options.outputDir, 'Movies', this.sanitizeFilename(cat.name));
                await this.ensureDir(categoryDir);

                for (let i = 0; i < streams.length; i++) {
                    const stream = streams[i];
                    onProgress({
                        total: streams.length,
                        current: i + 1,
                        currentName: stream.name,
                        type: 'vod'
                    });

                    // Format: Title (Year).strm
                    // Note: Xtream name often includes year or quality. We might rely on raw name or try to parse.
                    // Simple approach: Use provided name.
                    const filename = `${this.normalizeTitle(stream.name)}.strm`;
                    // Actually .strm file content is the URL. The file name should end in .strm.
                    // The inner URL should point to the stream.
                    
                    const filePath = path.join(categoryDir, filename);
                    const streamUrl = `${source.host}/movie/${source.username}/${source.password}/${stream.stream_id}.${stream.container_extension}`;

                    await fs.promises.writeFile(filePath, streamUrl);
                    report.created++;
                }
            } catch (error: any) {
                report.errors++;
                report.details.push(`Error processing VOD category ${cat.name}: ${error.message}`);
                this.error('vod:category:error', { id: cat.id, name: cat.name, error: error?.message, stack: error?.stack });
            }
        }

        // Process Series
        for (const cat of seriesCategories) {
            try {
                const seriesList = await IptvService.getSeries(source.host, source.username, source.password, cat.id);
                
                // We need to limit concurrency for series info fetching
                const CONCURRENCY = 5;
                const chunks = [];
                for (let i = 0; i < seriesList.length; i += CONCURRENCY) {
                    chunks.push(seriesList.slice(i, i + CONCURRENCY));
                }

                let processedSeries = 0;

                for (const chunk of chunks) {
                    await Promise.all(chunk.map(async (series) => {
                        try {
                            const info = await IptvService.getSeriesInfo(source.host, source.username, source.password, series.series_id.toString());
                            const seriesName = this.normalizeTitle(series.name);
                            const seriesDir = path.join(options.outputDir, 'Series', this.sanitizeFilename(cat.name), seriesName);
                            
                            if (info.episodes) {
                                for (const seasonKey of Object.keys(info.episodes)) {
                                    // seasonKey is usually "1", "2" etc.
                                    const episodes = info.episodes[seasonKey];
                                    const seasonDir = path.join(seriesDir, `Season ${seasonKey}`);
                                    await this.ensureDir(seasonDir);

                                    for (const ep of episodes) {
                                        // Format: Series Name - SXXEYY - Episode Title.strm
                                        const seasonNum = ep.season.toString().padStart(2, '0');
                                        const episodeNum = ep.episode_num.toString().padStart(2, '0');
                                        const epTitleText = ep.title ? this.normalizeTitle(ep.title) : '';
                                        const epTitle = epTitleText ? ` - ${epTitleText}` : '';
                                        const filename = `${seriesName} - S${seasonNum}E${episodeNum}${epTitle}.strm`;
                                        const filePath = path.join(seasonDir, filename);
                                        
                                        const streamUrl = `${source.host}/series/${source.username}/${source.password}/${ep.id}.${ep.container_extension}`;
                                        
                                        await fs.promises.writeFile(filePath, streamUrl);
                                        report.created++;
                                    }
                                }
                            }
                        } catch (e: any) {
                            report.errors++;
                            report.details.push(`Error processing series ${series.name}: ${e.message}`);
                        }
                    }));
                    
                    processedSeries += chunk.length;
                    onProgress({
                        total: seriesList.length,
                        current: processedSeries,
                        currentName: `Series Batch (${processedSeries}/${seriesList.length})`,
                        type: 'series'
                    });
                }

            } catch (error: any) {
                report.errors++;
                report.details.push(`Error processing Series category ${cat.name}: ${error.message}`);
                this.error('series:category:error', { id: cat.id, name: cat.name, error: error?.message, stack: error?.stack });
            }
        }
    }
}
