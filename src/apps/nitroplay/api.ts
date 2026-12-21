import { ServerConnections } from 'lib/jellyfin-apiclient';

import type {
    ActivityComment,
    ActivityFeedItem,
    CatalogDetail,
    CreateWatchSessionPayload,
    CustomList,
    DiscoverHome,
    MediaRequest,
    MediaSummary,
    NotificationListResponse,
    PendingWatchPrompt,
    SocialAdminSettings,
    TraktImportItem,
    TraktImportResult,
    UpdateParticipantRatingPayload,
    UserNotificationPrefs,
    UserSocialProfile,
    UserSummary,
    WatchSession
} from './types';

function getAuthContext(): { baseUrl: string; token: string } {
    const client = ServerConnections.currentApiClient();
    if (!client) {
        return { baseUrl: '', token: '' };
    }

    const rawBase = typeof client.serverAddress === 'function' ? client.serverAddress() : '';
    const baseUrl = (rawBase || '').replace(/\/+$/, '');
    const token = typeof client.accessToken === 'function' ? (client.accessToken() || '') : '';
    return { baseUrl, token };
}

export function resolveServerAssetUrl(url?: string | null): string | undefined {
    if (!url) return undefined;
    if (url.indexOf('http://') === 0 || url.indexOf('https://') === 0) {
        return url;
    }

    const { baseUrl } = getAuthContext();
    const path = url.charAt(0) === '/' ? url : `/${url}`;
    return baseUrl ? `${baseUrl}${path}` : path;
}

async function nitroFetch<T>(
    path: string,
    options?: {
        method?: string;
        body?: unknown;
    }
): Promise<T> {
    const { baseUrl, token } = getAuthContext();
    const url = `${baseUrl}${path}`;
    const headers: Record<string, string> = {
        Accept: 'application/json; profile="CamelCase"'
    };

    if (token) {
        headers['X-Emby-Token'] = token;
        headers.Authorization = `MediaBrowser Token="${token}"`;
    }

    let body: string | undefined;
    if (options && options.body !== undefined) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(options.body);
    }

    const resp = await fetch(url, {
        method: (options && options.method) || 'GET',
        headers,
        body
    });

    if (!resp.ok) {
        const text = await resp.text().catch(() => '');
        throw new Error(text || `Erro HTTP ${resp.status}`);
    }

    if (resp.status === 204) {
        return undefined as unknown as T;
    }

    const text = await resp.text();
    if (!text) {
        return undefined as unknown as T;
    }

    return JSON.parse(text) as T;
}

export const nitroPlayApi = {
    getDiscover: () => nitroFetch<DiscoverHome>('/NitroPlay/Discover'),

    searchCatalog: (query: string, mediaType?: string) => {
        const params = [`query=${encodeURIComponent(query)}`];
        if (mediaType && mediaType !== 'all') {
            params.push(`mediaType=${encodeURIComponent(mediaType)}`);
        }
        return nitroFetch<MediaSummary[]>(`/NitroPlay/Search?${params.join('&')}`);
    },

    getCatalogDetail: (mediaType: string, tmdbId: number) =>
        nitroFetch<CatalogDetail>(`/NitroPlay/Catalog/${encodeURIComponent(mediaType)}/${tmdbId}`),

    getLibraryItemSocial: (itemId: string) =>
        nitroFetch<CatalogDetail>(`/NitroPlay/LibraryItem/${encodeURIComponent(itemId)}/Social`),

    createSession: (payload: CreateWatchSessionPayload) =>
        nitroFetch<WatchSession>('/NitroPlay/Sessions', { method: 'POST', body: payload }),

    getSession: (sessionId: string) =>
        nitroFetch<WatchSession>(`/NitroPlay/Sessions/${encodeURIComponent(sessionId)}`),

    rateSession: (sessionId: string, payload: UpdateParticipantRatingPayload) =>
        nitroFetch<WatchSession>(`/NitroPlay/Sessions/${encodeURIComponent(sessionId)}/Rating`, {
            method: 'PUT',
            body: payload
        }),

    deleteSession: (sessionId: string) =>
        nitroFetch<void>(`/NitroPlay/Sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' }),

    getDiary: (userId?: string, skip = 0, limit = 40) => {
        const params = [`skip=${skip}`, `limit=${limit}`];
        if (userId) params.push(`userId=${encodeURIComponent(userId)}`);
        return nitroFetch<WatchSession[]>(`/NitroPlay/Diary?${params.join('&')}`);
    },

    getPendingPrompts: () => nitroFetch<PendingWatchPrompt[]>('/NitroPlay/Prompts'),

    dismissPrompt: (promptId: string) =>
        nitroFetch<void>(`/NitroPlay/Prompts/${encodeURIComponent(promptId)}/Dismiss`, { method: 'POST' }),

    listRequests: (status?: string, skip = 0, limit = 60) => {
        const params = [`skip=${skip}`, `limit=${limit}`];
        if (status && status !== 'all') params.push(`status=${encodeURIComponent(status)}`);
        return nitroFetch<MediaRequest[]>(`/NitroPlay/Requests?${params.join('&')}`);
    },

    createOrVoteRequest: (tmdbId: number, mediaType: string, note?: string, seasons?: number[]) =>
        nitroFetch<MediaRequest>('/NitroPlay/Requests', {
            method: 'POST',
            body: { tmdbId, mediaType, note, seasons }
        }),

    toggleRequestVote: (requestId: string) =>
        nitroFetch<MediaRequest>(`/NitroPlay/Requests/${encodeURIComponent(requestId)}/Vote`, { method: 'POST' }),

    updateRequestStatus: (requestId: string, status: string, adminNote?: string) =>
        nitroFetch<MediaRequest>(`/NitroPlay/Requests/${encodeURIComponent(requestId)}/Status`, {
            method: 'PATCH',
            body: { status, adminNote }
        }),

    deleteRequest: (requestId: string) =>
        nitroFetch<void>(`/NitroPlay/Requests/${encodeURIComponent(requestId)}`, { method: 'DELETE' }),

    getFeed: (options?: { userId?: string; type?: string; skip?: number; limit?: number }) => {
        const params: string[] = [];
        if (options && options.userId) params.push(`userId=${encodeURIComponent(options.userId)}`);
        if (options && options.type && options.type !== 'all') params.push(`type=${encodeURIComponent(options.type)}`);
        params.push(`skip=${(options && options.skip) || 0}`);
        params.push(`limit=${(options && options.limit) || 25}`);
        return nitroFetch<ActivityFeedItem[]>(`/NitroPlay/Feed?${params.join('&')}`);
    },

    toggleReaction: (eventId: string, emoji: string) =>
        nitroFetch<Record<string, number>>(`/NitroPlay/Feed/${encodeURIComponent(eventId)}/Reactions`, {
            method: 'POST',
            body: { emoji }
        }),

    addComment: (eventId: string, body: string, hasSpoiler: boolean) =>
        nitroFetch<ActivityComment>(`/NitroPlay/Feed/${encodeURIComponent(eventId)}/Comments`, {
            method: 'POST',
            body: { body, hasSpoiler }
        }),

    deleteComment: (commentId: string) =>
        nitroFetch<void>(`/NitroPlay/Feed/Comments/${encodeURIComponent(commentId)}`, { method: 'DELETE' }),

    getUsers: () => nitroFetch<UserSummary[]>('/NitroPlay/Users'),

    getUserProfile: (userId: string) =>
        nitroFetch<UserSocialProfile>(`/NitroPlay/Users/${encodeURIComponent(userId)}/Profile`),

    getWatchlist: (userId?: string) => {
        const q = userId ? `?userId=${encodeURIComponent(userId)}` : '';
        return nitroFetch<MediaSummary[]>(`/NitroPlay/Watchlist${q}`);
    },

    toggleWatchlist: (mediaType: string, tmdbId: number) =>
        nitroFetch<{ inWatchlist: boolean }>(`/NitroPlay/Watchlist/${encodeURIComponent(mediaType)}/${tmdbId}/Toggle`, {
            method: 'POST'
        }),

    getLists: (userId?: string) => {
        const q = userId ? `?userId=${encodeURIComponent(userId)}` : '';
        return nitroFetch<CustomList[]>(`/NitroPlay/Lists${q}`);
    },

    createList: (title: string, description?: string, isPublic = true) =>
        nitroFetch<CustomList>('/NitroPlay/Lists', {
            method: 'POST',
            body: { title, description, isPublic }
        }),

    addItemToList: (listId: string, tmdbId: number, mediaType: string, note?: string) =>
        nitroFetch<CustomList>(`/NitroPlay/Lists/${encodeURIComponent(listId)}/Items`, {
            method: 'POST',
            body: { tmdbId, mediaType, note }
        }),

    removeItemFromList: (listId: string, mediaType: string, tmdbId: number) =>
        nitroFetch<void>(`/NitroPlay/Lists/${encodeURIComponent(listId)}/Items/${encodeURIComponent(mediaType)}/${tmdbId}`, {
            method: 'DELETE'
        }),

    deleteList: (listId: string) =>
        nitroFetch<void>(`/NitroPlay/Lists/${encodeURIComponent(listId)}`, { method: 'DELETE' }),

    getNotifications: (unreadOnly = false, limit = 40) =>
        nitroFetch<NotificationListResponse>(`/NitroPlay/Notifications?unreadOnly=${unreadOnly ? 'true' : 'false'}&limit=${limit}`),

    markNotificationRead: (id: string) =>
        nitroFetch<void>(`/NitroPlay/Notifications/${encodeURIComponent(id)}/Read`, { method: 'POST' }),

    markAllNotificationsRead: () =>
        nitroFetch<void>('/NitroPlay/Notifications/ReadAll', { method: 'POST' }),

    getMyPreferences: () => nitroFetch<UserNotificationPrefs>('/NitroPlay/Me/Preferences'),

    updateMyPreferences: (prefs: UserNotificationPrefs) =>
        nitroFetch<UserNotificationPrefs>('/NitroPlay/Me/Preferences', { method: 'PUT', body: prefs }),

    importTrakt: (traktUsername?: string, items?: TraktImportItem[]) =>
        nitroFetch<TraktImportResult>('/NitroPlay/Import/Trakt', {
            method: 'POST',
            body: { traktUsername: traktUsername || null, items: items || [] }
        }),

    getAdminSettings: () => nitroFetch<SocialAdminSettings>('/NitroPlay/Admin/Settings'),

    updateAdminSettings: (settings: SocialAdminSettings) =>
        nitroFetch<SocialAdminSettings>('/NitroPlay/Admin/Settings', { method: 'PUT', body: settings }),

    testAdminNotification: () =>
        nitroFetch<Record<string, string>>('/NitroPlay/Admin/TestNotification', { method: 'POST' })
};

export function formatRelativeDate(isoDate?: string): string {
    if (!isoDate) return '';
    const d = new Date(isoDate);
    const diffMs = Date.now() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'agora';
    if (diffMin < 60) return `há ${diffMin} min`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `há ${diffH}h`;
    const diffD = Math.floor(diffH / 24);
    if (diffD < 7) return `há ${diffD}d`;
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTimeBr(isoDate?: string): string {
    if (!isoDate) return '';
    const d = new Date(isoDate);
    return d.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}
