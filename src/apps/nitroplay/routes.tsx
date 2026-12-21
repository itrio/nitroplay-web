import React from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';

export const NITROPLAY_SOCIAL_ROUTES: RouteObject[] = [
    {
        path: 'nitroplay',
        element: <Navigate replace to='/nitroplay/feed' />
    },
    {
        path: 'nitroplay/feed',
        lazy: async () => ({ Component: (await import('./pages/FeedPage')).default })
    },
    {
        path: 'nitroplay/discover',
        lazy: async () => ({ Component: (await import('./pages/DiscoverPage')).default })
    },
    {
        path: 'nitroplay/requests',
        lazy: async () => ({ Component: (await import('./pages/RequestsPage')).default })
    },
    {
        path: 'nitroplay/diary',
        lazy: async () => ({ Component: (await import('./pages/DiaryPage')).default })
    },
    {
        path: 'nitroplay/title/:mediaType/:tmdbId',
        lazy: async () => ({ Component: (await import('./pages/TitleDetailPage')).default })
    },
    {
        path: 'nitroplay/session/:sessionId',
        lazy: async () => ({ Component: (await import('./pages/SessionDetailPage')).default })
    },
    {
        path: 'nitroplay/profile',
        lazy: async () => ({ Component: (await import('./pages/ProfilePage')).default })
    },
    {
        path: 'nitroplay/profile/:userId',
        lazy: async () => ({ Component: (await import('./pages/ProfilePage')).default })
    },
    {
        path: 'nitroplay/settings',
        lazy: async () => ({ Component: (await import('./pages/SettingsPage')).default })
    },
    {
        path: 'nitroplay/admin',
        lazy: async () => ({ Component: (await import('./pages/AdminSettingsPage')).default })
    }
];
