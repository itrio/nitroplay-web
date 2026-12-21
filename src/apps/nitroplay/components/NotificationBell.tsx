import DoneAll from '@mui/icons-material/DoneAll';
import Notifications from '@mui/icons-material/Notifications';
import NotificationsNone from '@mui/icons-material/NotificationsNone';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Popover from '@mui/material/Popover';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useApi } from 'hooks/useApi';

import { formatRelativeDate, nitroPlayApi, resolveServerAssetUrl } from '../api';
import type { NotificationItem } from '../types';

function normalizeActionRoute(actionUrl?: string): string {
    if (!actionUrl) return '/nitroplay/feed';
    const bangIdx = actionUrl.indexOf('#!');
    if (bangIdx !== -1) {
        return actionUrl.substring(bangIdx + 2);
    }
    const hashIdx = actionUrl.indexOf('#/');
    if (hashIdx !== -1) {
        return actionUrl.substring(hashIdx + 1);
    }
    if (actionUrl.charAt(0) === '/') {
        return actionUrl;
    }
    return '/nitroplay/feed';
}

export const NotificationBell: React.FC = () => {
    const { user } = useApi();
    const location = useLocation();
    const navigate = useNavigate();

    const [ anchorEl, setAnchorEl ] = useState<HTMLElement | null>(null);
    const [ unreadCount, setUnreadCount ] = useState<number>(0);
    const [ items, setItems ] = useState<NotificationItem[]>([]);

    const loadNotifications = useCallback(() => {
        if (!user) return;
        nitroPlayApi.getNotifications(false, 25)
            .then(resp => {
                setUnreadCount(resp.unreadCount || 0);
                setItems(resp.items || []);
            })
            .catch(() => undefined);
    }, [ user ]);

    useEffect(() => {
        loadNotifications();
    }, [ loadNotifications, location.pathname ]);

    useEffect(() => {
        if (!user) return undefined;
        const timer = window.setInterval(loadNotifications, 30000);
        return () => window.clearInterval(timer);
    }, [ user, loadNotifications ]);

    if (!user) return null;

    const open = Boolean(anchorEl);

    const handleOpen = (e: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(e.currentTarget);
        loadNotifications();
    };

    const handleClose = () => setAnchorEl(null);

    const handleClickItem = async (item: NotificationItem) => {
        if (!item.isRead) {
            setItems(prev => prev.map(x => (x.id === item.id ? { ...x, isRead: true } : x)));
            setUnreadCount(prev => Math.max(0, prev - 1));
            nitroPlayApi.markNotificationRead(item.id).catch(() => undefined);
        }
        handleClose();
        navigate(normalizeActionRoute(item.actionUrl));
    };

    const handleMarkAllRead = async () => {
        await nitroPlayApi.markAllNotificationsRead().catch(() => undefined);
        setUnreadCount(0);
        setItems(prev => prev.map(x => ({ ...x, isRead: true })));
    };

    return (
        <>
            <Tooltip title='Notificações NitroPlay'>
                <IconButton
                    size='large'
                    color='inherit'
                    aria-label='Notificações NitroPlay'
                    onClick={handleOpen}
                >
                    <Badge
                        badgeContent={unreadCount}
                        max={99}
                        sx={{
                            '& .MuiBadge-badge': {
                                backgroundColor: '#ff9b26',
                                color: '#0b1b36',
                                fontWeight: 800
                            }
                        }}
                    >
                        {unreadCount > 0 ? <Notifications sx={{ color: '#ffba52' }} /> : <NotificationsNone />}
                    </Badge>
                </IconButton>
            </Tooltip>

            <Popover
                open={open}
                anchorEl={anchorEl}
                onClose={handleClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                PaperProps={{
                    sx: {
                        width: 380,
                        maxWidth: '92vw',
                        maxHeight: 500,
                        background: 'linear-gradient(165deg, #0e2244, #091529)',
                        border: '1px solid rgba(60, 153, 212, 0.35)',
                        borderRadius: 3,
                        color: '#f3f6fb',
                        boxShadow: '0 14px 36px rgba(0,0,0,0.55)'
                    }
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.5 }}>
                    <Typography variant='subtitle1' sx={{ fontWeight: 800, color: '#ff9b26' }}>
                        Notificações
                    </Typography>
                    {unreadCount > 0 && (
                        <Button
                            size='small'
                            startIcon={<DoneAll fontSize='small' />}
                            onClick={handleMarkAllRead}
                            sx={{ textTransform: 'none', color: '#8fd3ff', fontSize: '0.78rem' }}
                        >
                            Marcar lidas
                        </Button>
                    )}
                </Box>
                <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />

                {items.length === 0 ? (
                    <Box sx={{ p: 3, textAlign: 'center', color: '#8faac9' }}>
                        <Typography variant='body2'>Nenhuma notificação por enquanto.</Typography>
                    </Box>
                ) : (
                    <Stack divider={<Divider sx={{ borderColor: 'rgba(255,255,255,0.06)' }} />} sx={{ maxHeight: 380, overflowY: 'auto' }}>
                        {items.map(item => (
                            <Box
                                key={item.id}
                                onClick={() => handleClickItem(item)}
                                sx={{
                                    display: 'flex',
                                    gap: 1.5,
                                    p: 1.5,
                                    cursor: 'pointer',
                                    backgroundColor: item.isRead ? 'transparent' : 'rgba(255, 155, 38, 0.1)',
                                    '&:hover': { backgroundColor: 'rgba(60, 153, 212, 0.16)' }
                                }}
                            >
                                {item.posterUrl && (
                                    <Box
                                        component='img'
                                        src={resolveServerAssetUrl(item.posterUrl)}
                                        alt=''
                                        sx={{ width: 42, height: 62, borderRadius: 1, objectFit: 'cover', flexShrink: 0 }}
                                    />
                                )}
                                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7 }}>
                                        {!item.isRead && (
                                            <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#ff9b26', flexShrink: 0 }} />
                                        )}
                                        <Typography variant='body2' sx={{ fontWeight: 700, color: '#fff' }} noWrap>
                                            {item.title}
                                        </Typography>
                                    </Box>
                                    <Typography variant='caption' sx={{ color: '#c6daef', display: 'block', mt: 0.3, lineHeight: 1.35 }}>
                                        {item.body}
                                    </Typography>
                                    <Typography variant='caption' sx={{ color: '#7b99bd', display: 'block', mt: 0.4 }}>
                                        {formatRelativeDate(item.createdAtUtc)}
                                    </Typography>
                                </Box>
                            </Box>
                        ))}
                    </Stack>
                )}

                <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />
                <Box sx={{ p: 1, textAlign: 'center' }}>
                    <Button
                        size='small'
                        fullWidth
                        onClick={() => {
                            handleClose();
                            navigate('/nitroplay/settings');
                        }}
                        sx={{ textTransform: 'none', color: '#8fd3ff' }}
                    >
                        Configurar alertas (Email, Telegram, WhatsApp)
                    </Button>
                </Box>
            </Popover>
        </>
    );
};

export default NotificationBell;
