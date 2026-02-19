import path from 'path';
import fs from 'fs-extra';
import { Readable } from 'stream';
import { app } from 'electron';

export interface RemoteManifest {
    id: string;
    name: string;
    description: string;
    version: string;
    route: string;
    iconName?: string;
    entry: string;
    settings?: string;
}

export interface InstalledModuleInfo {
    id: string;
    name: string;
    description: string;
    version: string;
    route?: string;
    iconName?: string;
    entryPath: string;
    manifestPath: string;
}

export class ModulesService {
    private static getModulesDir() {
        return path.join(app.getPath('userData'), 'modules');
    }

    private static resolveEntryUrl(manifestUrl: string, entry: string) {
        if (entry.startsWith('http://') || entry.startsWith('https://')) {
            return entry;
        }
        const base = new URL(manifestUrl);
        return new URL(entry, base).toString();
    }

    private static async downloadFile(url: string, dest: string) {
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error(`Failed to download ${url}: ${res.statusText}`);
        }
        if (!res.body) {
            throw new Error('No response body');
        }

        await fs.ensureDir(path.dirname(dest));

        const fileStream = fs.createWriteStream(dest);
        const nodeStream = Readable.fromWeb(res.body as any);

        return new Promise<void>((resolve, reject) => {
            nodeStream.pipe(fileStream);
            nodeStream.on('error', reject);
            fileStream.on('finish', () => resolve());
        });
    }

    static async installFromManifest(manifestUrl: string): Promise<InstalledModuleInfo> {
        const res = await fetch(manifestUrl);
        if (!res.ok) {
            throw new Error(`Failed to fetch manifest ${manifestUrl}: ${res.statusText}`);
        }
        const manifest = (await res.json()) as RemoteManifest;
        if (!manifest.id || !manifest.entry) {
            throw new Error('Invalid manifest: missing id or entry');
        }

        const modulesDir = this.getModulesDir();
        const moduleDir = path.join(modulesDir, manifest.id);

        await fs.ensureDir(modulesDir);
        await fs.emptyDir(moduleDir);

        const manifestPath = path.join(moduleDir, 'manifest.json');
        await fs.writeJson(manifestPath, manifest);

        const entryUrl = this.resolveEntryUrl(manifestUrl, manifest.entry);
        const entryPath = path.join(moduleDir, 'entry.js');
        await this.downloadFile(entryUrl, entryPath);
        
        try {
            const settingsUrl = manifest.settings
              ? this.resolveEntryUrl(manifestUrl, manifest.settings)
              : this.resolveEntryUrl(manifestUrl, manifest.entry.replace(/[^/]+$/, 'settings.js'));
            const settingsPath = path.join(moduleDir, 'settings.js');
            await this.downloadFile(settingsUrl, settingsPath);
        } catch {
            // Optional: ignore if settings.js does not exist
        }

        return {
            id: manifest.id,
            name: manifest.name,
            description: manifest.description,
            version: manifest.version,
            route: manifest.route,
            iconName: manifest.iconName,
            entryPath,
            manifestPath,
        };
    }

    static async listInstalled(): Promise<InstalledModuleInfo[]> {
        const modulesDir = this.getModulesDir();
        await fs.ensureDir(modulesDir);

        const entries = await fs.readdir(modulesDir, { withFileTypes: true });
        const result: InstalledModuleInfo[] = [];

        for (const entry of entries) {
            if (!entry.isDirectory()) continue;
            const moduleDir = path.join(modulesDir, entry.name);
            const manifestPath = path.join(moduleDir, 'manifest.json');
            const entryPath = path.join(moduleDir, 'entry.js');

            if (!(await fs.pathExists(manifestPath)) || !(await fs.pathExists(entryPath))) {
                continue;
            }

            try {
                const manifest = (await fs.readJson(manifestPath)) as Partial<RemoteManifest>;
                result.push({
                    id: manifest.id || entry.name,
                    name: manifest.name || manifest.id || entry.name,
                    description: manifest.description || '',
                    version: manifest.version || '',
                    route: manifest.route,
                    iconName: manifest.iconName,
                    entryPath,
                    manifestPath,
                });
            } catch {
            }
        }

        return result;
    }

    static async remove(id: string): Promise<boolean> {
        const modulesDir = this.getModulesDir();
        const moduleDir = path.join(modulesDir, id);
        if (!(await fs.pathExists(moduleDir))) {
            return false;
        }
        await fs.remove(moduleDir);
        return true;
    }
}
