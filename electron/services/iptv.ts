import axios from 'axios';
import { URL } from 'url';

export interface XtreamUserInfo {
    username: string;
    password: string;
    message: string;
    auth: number;
    status: string;
    exp_date: string | null;
    is_trial: string;
    active_cons: string;
    created_at: string;
    max_connections: string;
    allowed_output_formats: string[];
}

export interface XtreamServerInfo {
    url: string;
    port: string;
    https_port: string;
    server_protocol: string;
    rtmp_port: string;
    timezone: string;
    timestamp_now: number;
    time_now: string;
}

export interface XtreamResponse {
    user_info: XtreamUserInfo;
    server_info: XtreamServerInfo;
}

export interface XtreamCategory {
    category_id: string;
    category_name: string;
    parent_id: number;
}

export interface XtreamVodStream {
    num: number | string;
    name: string;
    stream_type: string;
    stream_id: number | string;
    stream_icon: string;
    rating: string;
    rating_5based: number | string;
    added: string;
    category_id: string;
    container_extension: string;
    direct_source?: string;
}

export interface XtreamSeries {
    num: number | string;
    name: string;
    series_id: number | string;
    cover: string;
    plot: string;
    cast: string;
    director: string;
    genre: string;
    releaseDate: string;
    last_modified: string;
    rating: string;
    rating_5based: number | string;
    backdrop_path: string[];
    youtube_trailer: string;
    episode_run_time: string;
    category_id: string;
}

export interface XtreamEpisode {
    id: string;
    episode_num: number | string;
    title: string;
    container_extension: string;
    info: {
        movie_image: string;
        plot: string;
        releasedate: string;
        rating: string;
        duration: string;
    };
    custom_sid?: string;
    added: string;
    season: number | string;
    direct_source?: string;
}

export interface XtreamSeriesInfo {
    seasons: any[];
    info: any;
    episodes: { [key: string]: XtreamEpisode[] };
}

export class IptvService {
    
    private static parseUrl(hostOrUrl: string, username?: string, password?: string) {
        let host = hostOrUrl;
        let user = username || '';
        let pass = password || '';

        if (hostOrUrl.includes('?') && (hostOrUrl.includes('username=') || hostOrUrl.includes('get.php'))) {
            try {
                const parsedUrl = new URL(hostOrUrl);
                const params = parsedUrl.searchParams;
                user = params.get('username') || user;
                pass = params.get('password') || pass;
                host = `${parsedUrl.protocol}//${parsedUrl.host}`;
            } catch (e) {
                console.error('Failed to parse IPTV URL', e);
            }
        }
        
        // Ensure host doesn't end with slash
        host = host.replace(/\/$/, '');
        
        return { host, user, pass };
    }

    static async checkSession(hostOrUrl: string, username?: string, password?: string): Promise<XtreamResponse> {
        const { host, user, pass } = this.parseUrl(hostOrUrl, username, password);

        if (!host || !user || !pass) {
            throw new Error('Informations de connexion incomplètes (Hôte, Utilisateur, Mot de passe requis)');
        }

        const apiUrl = `${host}/player_api.php`;

        try {
            console.log(`[IPTV] Checking ${apiUrl} for user ${user}`);
            const response = await axios.get(apiUrl, {
                params: {
                    username: user,
                    password: pass
                },
                timeout: 10000
            });

            if (response.data && response.data.user_info) {
                if (response.data.user_info.auth === 0) {
                    throw new Error('Authentification échouée');
                }
                return response.data as XtreamResponse;
            } else {
                throw new Error('Réponse invalide du serveur');
            }
        } catch (error: any) {
            console.error('[IPTV] Error:', error.message);
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 404) throw new Error('API non trouvée sur ce serveur');
                if (error.response?.status === 401 || error.response?.status === 403) throw new Error('Accès refusé / Identifiants invalides');
                if (error.code === 'ECONNABORTED') throw new Error('Délai d\'attente dépassé');
                if (error.code === 'ENOTFOUND') throw new Error('Serveur introuvable');
            }
            throw error;
        }
    }

    static async getCategories(hostOrUrl: string, username: string, password: string, type: 'vod' | 'series'): Promise<XtreamCategory[]> {
        const { host, user, pass } = this.parseUrl(hostOrUrl, username, password);
        const action = type === 'vod' ? 'get_vod_categories' : 'get_series_categories';
        const apiUrl = `${host}/player_api.php`;

        try {
            const response = await axios.get(apiUrl, {
                params: { username: user, password: pass, action }
            });
            if (Array.isArray(response.data)) {
                return response.data;
            }
            return [];
        } catch (error) {
            console.error(`[IPTV] Failed to get ${type} categories`, error);
            throw error;
        }
    }

    static async getVodStreams(hostOrUrl: string, username: string, password: string, categoryId?: string): Promise<XtreamVodStream[]> {
        const { host, user, pass } = this.parseUrl(hostOrUrl, username, password);
        const apiUrl = `${host}/player_api.php`;
        const params: any = { username: user, password: pass, action: 'get_vod_streams' };
        if (categoryId) params.category_id = categoryId;

        try {
            const response = await axios.get(apiUrl, { params });
            if (Array.isArray(response.data)) {
                return response.data;
            }
            return [];
        } catch (error) {
            console.error(`[IPTV] Failed to get VOD streams`, error);
            throw error;
        }
    }

    static async getSeries(hostOrUrl: string, username: string, password: string, categoryId?: string): Promise<XtreamSeries[]> {
        const { host, user, pass } = this.parseUrl(hostOrUrl, username, password);
        const apiUrl = `${host}/player_api.php`;
        const params: any = { username: user, password: pass, action: 'get_series' };
        if (categoryId) params.category_id = categoryId;

        try {
            const response = await axios.get(apiUrl, { params });
            if (Array.isArray(response.data)) {
                return response.data;
            }
            return [];
        } catch (error) {
            console.error(`[IPTV] Failed to get series`, error);
            throw error;
        }
    }

    static async getSeriesInfo(hostOrUrl: string, username: string, password: string, seriesId: string): Promise<XtreamSeriesInfo> {
        const { host, user, pass } = this.parseUrl(hostOrUrl, username, password);
        const apiUrl = `${host}/player_api.php`;
        
        try {
            const response = await axios.get(apiUrl, {
                params: { username: user, password: pass, action: 'get_series_info', series_id: seriesId }
            });
            return response.data;
        } catch (error) {
            console.error(`[IPTV] Failed to get series info for ${seriesId}`, error);
            throw error;
        }
    }
}
