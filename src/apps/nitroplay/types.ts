export interface UserSummary {
    id: string;
    name: string;
    isAdmin: boolean;
    avatarUrl: string;
}

export interface MediaSummary {
    tmdbId: number;
    mediaType: 'movie' | 'tv' | string;
    title: string;
    originalTitle?: string;
    overview?: string;
    posterUrl?: string;
    backdropUrl?: string;
    releaseYear?: number;
    runtimeMinutes?: number;
    tmdbRating?: number;
    genres: string[];
    isAvailableInLibrary: boolean;
    jellyfinItemId?: string;
    activeRequest?: MediaRequest;
    friendsAverageRating?: number;
    friendsWatchedCount: number;
}

export interface CastMember {
    id: number;
    name: string;
    character?: string;
    profileUrl?: string;
}

export interface SeasonSummary {
    seasonNumber: number;
    name: string;
    episodeCount: number;
    posterUrl?: string;
    airDate?: string;
}

export interface FriendRatingSummary {
    user: UserSummary;
    rating?: number;
    reviewText?: string;
    hasSpoiler: boolean;
    liked: boolean;
    watchedAtUtc: string;
    location?: string;
    sessionId: string;
}

export interface WatchSessionParticipant {
    user: UserSummary;
    status: 'confirmed' | 'pending_rating' | string;
    rating?: number;
    reviewText?: string;
    hasSpoiler: boolean;
    liked: boolean;
    ratedAtUtc?: string;
}

export interface WatchSession {
    id: string;
    creator: UserSummary;
    media: MediaSummary;
    seasonNumber?: number;
    episodeNumber?: number;
    episodeTitle?: string;
    watchedAtUtc: string;
    location?: string;
    isRewatch: boolean;
    isGroupSession: boolean;
    participants: WatchSessionParticipant[];
    createdAtUtc: string;
}

export interface CatalogDetail {
    media: MediaSummary;
    tagline?: string;
    status?: string;
    numberOfSeasons?: number;
    numberOfEpisodes?: number;
    cast: CastMember[];
    seasons: SeasonSummary[];
    inMyWatchlist: boolean;
    myLatestRating?: number;
    myWatchCount: number;
    friendsSessions: WatchSession[];
    friendsRatings: FriendRatingSummary[];
}

export interface DiscoverHome {
    tmdbConfigured: boolean;
    trending: MediaSummary[];
    popularMovies: MediaSummary[];
    popularSeries: MediaSummary[];
    upcomingMovies: MediaSummary[];
}

export interface CreateWatchSessionPayload {
    tmdbId: number;
    mediaType: string;
    seasonNumber?: number;
    episodeNumber?: number;
    episodeTitle?: string;
    jellyfinItemId?: string;
    watchedAtUtc?: string;
    location?: string;
    isRewatch?: boolean;
    companionUserIds: string[];
    rating?: number;
    reviewText?: string;
    hasSpoiler: boolean;
    liked: boolean;
    dismissPromptId?: string;
    fallbackTitle?: string;
    fallbackPosterPath?: string;
    fallbackReleaseYear?: number;
}

export interface UpdateParticipantRatingPayload {
    rating?: number;
    reviewText?: string;
    hasSpoiler: boolean;
    liked: boolean;
}

export interface PendingWatchPrompt {
    id: string;
    tmdbId: number;
    mediaType: string;
    seasonNumber?: number;
    episodeNumber?: number;
    title: string;
    posterUrl?: string;
    jellyfinItemId?: string;
    finishedAtUtc: string;
    sessionId?: string;
    location?: string;
    companionsSummary?: string;
}

export interface ActiveWatchRoom {
    deviceId: string;
    deviceName?: string;
    locationLabel: string;
    isCustomLocation: boolean;
    isActive: boolean;
    companionUserIds: string[];
    companions: UserSummary[];
    startedAtUtc?: string;
    expiresAtUtc?: string;
}

export interface UpdateWatchRoomPayload {
    deviceId?: string;
    deviceName?: string;
    clientName?: string;
    customLocationName?: string;
    companionUserIds: string[];
}

export interface DeviceLocation {
    deviceId: string;
    defaultDeviceName?: string;
    customLocationName?: string;
    effectiveLocation: string;
    clientName?: string;
    updatedAtUtc: string;
}

export interface MediaRequest {
    id: string;
    media: MediaSummary;
    seasons?: number[];
    requestedBy: UserSummary;
    note?: string;
    status: 'pending' | 'approved' | 'available' | 'declined' | string;
    adminNote?: string;
    fulfilledJellyfinItemId?: string;
    voteCount: number;
    hasMyVote: boolean;
    voters: UserSummary[];
    createdAtUtc: string;
    updatedAtUtc: string;
}

export interface ActivityComment {
    id: string;
    user: UserSummary;
    body: string;
    hasSpoiler: boolean;
    createdAtUtc: string;
}

export interface ActivityFeedItem {
    id: string;
    actor: UserSummary;
    eventType: 'watch_session' | 'rating' | 'request' | 'request_available' | string;
    targetId: string;
    media?: MediaSummary;
    session?: WatchSession;
    request?: MediaRequest;
    reactionCounts: Record<string, number>;
    myReaction?: string;
    comments: ActivityComment[];
    createdAtUtc: string;
}

export interface NotificationItem {
    id: string;
    type: string;
    title: string;
    body: string;
    actionUrl?: string;
    posterUrl?: string;
    referenceId?: string;
    isRead: boolean;
    createdAtUtc: string;
}

export interface NotificationListResponse {
    unreadCount: number;
    items: NotificationItem[];
}

export interface UserNotificationPrefs {
    email?: string;
    telegramChatId?: string;
    whatsAppPhone?: string;
    webhookUrl?: string;
    notifyInApp: boolean;
    notifyEmail: boolean;
    notifyExternal: boolean;
    ratingScale: 'stars_5' | 'score_10' | string;
    savedLocations: string[];
    bio?: string;
}

export interface CustomListItem {
    media: MediaSummary;
    position: number;
    note?: string;
    addedAtUtc: string;
}

export interface CustomList {
    id: string;
    owner: UserSummary;
    title: string;
    description?: string;
    isPublic: boolean;
    itemCount: number;
    items: CustomListItem[];
    createdAtUtc: string;
    updatedAtUtc: string;
}

export interface UserSocialProfile {
    user: UserSummary;
    bio?: string;
    moviesWatched: number;
    seriesWatched: number;
    totalSessions: number;
    groupSessionsCount: number;
    totalMinutesWatched: number;
    ratingsCount: number;
    averageRating?: number;
    ratingDistribution: Record<string, number>;
    watchlistCount: number;
    listsCount: number;
    commonTitlesWithViewer?: number;
    compatibilityPercent?: number;
    recentDiary: WatchSession[];
    watchlistPreview: MediaSummary[];
    lists: CustomList[];
}

export interface TraktImportItem {
    tmdbId: number;
    mediaType: string;
    title?: string;
    releaseYear?: number;
    watchedAtUtc?: string;
    rating?: number;
    addToWatchlistOnly?: boolean;
}

export interface TraktImportResult {
    sessionsImported: number;
    ratingsImported: number;
    watchlistImported: number;
    skippedDuplicates: number;
    warnings: string[];
}

export interface SocialAdminSettings {
    publicBaseUrl?: string;
    tmdbApiKey?: string;
    hasTmdbApiKey: boolean;
    tmdbLanguage: string;
    smtpEnabled: boolean;
    smtpHost?: string;
    smtpPort: number;
    smtpUseSsl: boolean;
    smtpUsername?: string;
    smtpPassword?: string;
    hasSmtpPassword: boolean;
    smtpFromEmail?: string;
    smtpFromName?: string;
    telegramEnabled: boolean;
    telegramBotToken?: string;
    hasTelegramBotToken: boolean;
    telegramAdminChatId?: string;
    evolutionApiEnabled: boolean;
    evolutionApiUrl?: string;
    evolutionApiKey?: string;
    hasEvolutionApiKey: boolean;
    evolutionInstanceName?: string;
    adminWhatsAppPhone?: string;
    webhookEnabled: boolean;
    adminWebhookUrl?: string;
    traktClientId?: string;
}
