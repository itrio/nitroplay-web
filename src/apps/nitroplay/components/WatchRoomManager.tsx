import CheckCircle from '@mui/icons-material/CheckCircle';
import Edit from '@mui/icons-material/Edit';
import Group from '@mui/icons-material/Group';
import Person from '@mui/icons-material/Person';
import Place from '@mui/icons-material/Place';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { useApi } from 'hooks/useApi';

import { nitroPlayApi, resolveServerAssetUrl } from '../api';
import type { ActiveWatchRoom, UserSummary } from '../types';

export const OPEN_WATCH_ROOM_EVENT = 'nitroplay:open-watchroom';
export const WATCH_ROOM_UPDATED_EVENT = 'nitroplay:watchroom-updated';

export function openWatchRoomDialog(): void {
    window.dispatchEvent(new CustomEvent(OPEN_WATCH_ROOM_EVENT));
}

export function notifyWatchRoomUpdated(room: ActiveWatchRoom): void {
    window.dispatchEvent(new CustomEvent(WATCH_ROOM_UPDATED_EVENT, { detail: room }));
}

export const WatchRoomManager: React.FC = () => {
    const { user } = useApi();
    const location = useLocation();

    const [ open, setOpen ] = useState(false);
    const [ room, setRoom ] = useState<ActiveWatchRoom | null>(null);
    const [ friends, setFriends ] = useState<UserSummary[]>([]);
    const [ selectedIds, setSelectedIds ] = useState<string[]>([]);
    const [ editingLocation, setEditingLocation ] = useState(false);
    const [ locationDraft, setLocationDraft ] = useState('');
    const [ saving, setSaving ] = useState(false);

    const userId = user && user.Id ? user.Id : '';
    const isVideoPage = location.pathname === '/video';

    const loadRoomAndFriends = useCallback(async (autoOpenIfNewSession: boolean) => {
        if (!userId) return;
        try {
            const [ currentRoom, allUsers ] = await Promise.all([
                nitroPlayApi.getWatchRoom(),
                nitroPlayApi.getUsers()
            ]);
            const myNorm = userId.replace(/-/g, '').toLowerCase();
            const otherUsers = (allUsers || []).filter(u => u.id.replace(/-/g, '').toLowerCase() !== myNorm);
            setRoom(currentRoom);
            setFriends(otherUsers);
            setSelectedIds(currentRoom.companionUserIds || []);
            setLocationDraft(currentRoom.locationLabel || '');
            notifyWatchRoomUpdated(currentRoom);

            if (autoOpenIfNewSession && otherUsers.length > 0 && !isVideoPage) {
                const sessionKey = `nitroplay_watchroom_prompted_${myNorm}`;
                if (!window.sessionStorage.getItem(sessionKey)) {
                    window.sessionStorage.setItem(sessionKey, '1');
                    setOpen(true);
                }
            }
        } catch {
            // ignore silently if offline or unauthorized
        }
    }, [ userId, isVideoPage ]);

    // Ask once automatically at the start of a new app session
    useEffect(() => {
        if (!userId) return;
        loadRoomAndFriends(true);
    }, [ userId, loadRoomAndFriends ]);

    // Listen to manual open requests from the top toolbar WatchRoomButton
    useEffect(() => {
        const handler = () => {
            setEditingLocation(false);
            loadRoomAndFriends(false).then(() => setOpen(true));
        };
        window.addEventListener(OPEN_WATCH_ROOM_EVENT, handler);
        return () => window.removeEventListener(OPEN_WATCH_ROOM_EVENT, handler);
    }, [ loadRoomAndFriends ]);

    if (!userId) return null;

    const toggleFriend = (id: string) => {
        setSelectedIds(prev => (
            prev.indexOf(id) !== -1
                ? prev.filter(x => x !== id)
                : [ ...prev, id ]
        ));
    };

    const handleSoloSkip = async () => {
        setSaving(true);
        try {
            const customLoc = editingLocation && locationDraft.trim() ? locationDraft.trim() : undefined;
            const updated = await nitroPlayApi.setWatchRoom([], customLoc);
            setRoom(updated);
            setSelectedIds([]);
            notifyWatchRoomUpdated(updated);
            setOpen(false);
        } catch {
            setOpen(false);
        } finally {
            setSaving(false);
        }
    };

    const handleStartCollective = async () => {
        setSaving(true);
        try {
            const customLoc = editingLocation && locationDraft.trim() ? locationDraft.trim() : undefined;
            const updated = await nitroPlayApi.setWatchRoom(selectedIds, customLoc);
            setRoom(updated);
            notifyWatchRoomUpdated(updated);
            setOpen(false);
        } catch {
            setOpen(false);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog
            open={open}
            onClose={saving ? undefined : () => setOpen(false)}
            maxWidth='sm'
            fullWidth
            PaperProps={{
                sx: {
                    background: 'linear-gradient(155deg, #0d2042, #081326)',
                    border: '1px solid rgba(255, 155, 38, 0.5)',
                    borderRadius: 3.5,
                    color: '#f3f6fb',
                    boxShadow: '0 20px 50px rgba(0,0,0,0.65)'
                }
            }}
        >
            <DialogTitle sx={{ pb: 1 }}>
                <Stack direction='row' alignItems='center' spacing={1.2}>
                    <Group sx={{ color: '#ff9b26', fontSize: 28 }} />
                    <Box>
                        <Typography variant='h6' sx={{ fontWeight: 900, color: '#fff', lineHeight: 1.2 }}>
                            🍿 Quem está assistindo agora?
                        </Typography>
                        <Typography variant='caption' sx={{ color: '#9ab6d6' }}>
                            Sessão Coletiva NitroPlay — opcional e pulável
                        </Typography>
                    </Box>
                </Stack>
            </DialogTitle>

            <DialogContent dividers sx={{ borderColor: 'rgba(255,255,255,0.1)' }}>
                {/* Automatic device location */}
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1.5,
                        p: 1.4,
                        mb: 2.2,
                        borderRadius: 2,
                        backgroundColor: 'rgba(60, 153, 212, 0.12)',
                        border: '1px solid rgba(60, 153, 212, 0.28)'
                    }}
                >
                    <Stack direction='row' alignItems='center' spacing={1} sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Place sx={{ color: '#ff9b26', fontSize: 20, flexShrink: 0 }} />
                        {editingLocation ? (
                            <TextField
                                size='small'
                                fullWidth
                                autoFocus
                                placeholder='Ex: TV da Sala, Quarto, Notebook...'
                                value={locationDraft}
                                onChange={e => setLocationDraft(e.target.value)}
                            />
                        ) : (
                            <Box sx={{ minWidth: 0 }}>
                                <Typography variant='caption' sx={{ color: '#8fd3ff', display: 'block', lineHeight: 1.1 }}>
                                    Local detectado automaticamente deste dispositivo
                                </Typography>
                                <Typography variant='subtitle2' sx={{ fontWeight: 800, color: '#fff' }} noWrap>
                                    {room ? room.locationLabel : 'Este dispositivo'}
                                </Typography>
                            </Box>
                        )}
                    </Stack>
                    {!editingLocation && (
                        <IconButton
                            size='small'
                            onClick={() => {
                                setLocationDraft(room ? room.locationLabel : '');
                                setEditingLocation(true);
                            }}
                            title='Dar um apelido para este dispositivo (ex: TV da Sala)'
                            sx={{ color: '#8fd3ff' }}
                        >
                            <Edit fontSize='small' />
                        </IconButton>
                    )}
                </Box>

                {/* Friend multi-select tiles */}
                {friends.length === 0 ? (
                    <Typography variant='body2' sx={{ color: '#9ab6d6', textAlign: 'center', py: 2 }}>
                        Nenhum outro usuário cadastrado na NitroPlay ainda.
                    </Typography>
                ) : (
                    <>
                        <Typography variant='body2' sx={{ color: '#d8e6f8', mb: 1.5 }}>
                            Toque nos amigos que estão assistindo com você agora:
                        </Typography>
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                                gap: 1.5,
                                mb: 2
                            }}
                        >
                            {friends.map(friend => {
                                const selected = selectedIds.indexOf(friend.id) !== -1;
                                return (
                                    <Box
                                        key={friend.id}
                                        onClick={() => toggleFriend(friend.id)}
                                        sx={{
                                            position: 'relative',
                                            p: 1.5,
                                            borderRadius: 2.5,
                                            textAlign: 'center',
                                            cursor: 'pointer',
                                            transition: 'all 0.15s ease',
                                            backgroundColor: selected ? 'rgba(255, 155, 38, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                                            border: selected ? '2px solid #ff9b26' : '2px solid rgba(255,255,255,0.1)',
                                            '&:hover': {
                                                borderColor: selected ? '#ffad47' : 'rgba(60,153,212,0.5)',
                                                transform: 'translateY(-2px)'
                                            }
                                        }}
                                    >
                                        {selected && (
                                            <CheckCircle
                                                sx={{
                                                    position: 'absolute',
                                                    top: 8,
                                                    right: 8,
                                                    fontSize: 20,
                                                    color: '#ff9b26'
                                                }}
                                            />
                                        )}
                                        <Avatar
                                            src={resolveServerAssetUrl(friend.avatarUrl)}
                                            sx={{
                                                width: 56,
                                                height: 56,
                                                mx: 'auto',
                                                mb: 0.8,
                                                fontSize: 22,
                                                border: selected ? '2px solid #ff9b26' : '2px solid rgba(60,153,212,0.4)'
                                            }}
                                        >
                                            {friend.name.charAt(0).toUpperCase()}
                                        </Avatar>
                                        <Typography variant='body2' sx={{ fontWeight: selected ? 800 : 600, color: '#fff' }} noWrap>
                                            {friend.name}
                                        </Typography>
                                    </Box>
                                );
                            })}
                        </Box>

                        <Typography variant='caption' sx={{ color: '#8fd3ff', display: 'block' }}>
                            ✨ Tudo que vocês assistirem será salvo automaticamente com data, hora e local no diário e na lista de assistidos de todos — e eles receberão o convite para avaliar!
                        </Typography>
                    </>
                )}
            </DialogContent>

            <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Button
                    variant='outlined'
                    startIcon={<Person />}
                    onClick={handleSoloSkip}
                    disabled={saving}
                    sx={{
                        borderColor: 'rgba(255,255,255,0.28)',
                        color: '#d8e6f8',
                        textTransform: 'none',
                        fontWeight: 700,
                        px: 2.2
                    }}
                >
                    Só eu (Pular)
                </Button>

                <Button
                    variant='contained'
                    startIcon={saving ? <CircularProgress size={16} color='inherit' /> : <Group />}
                    onClick={handleStartCollective}
                    disabled={saving || selectedIds.length === 0}
                    sx={{
                        backgroundColor: '#ff9b26',
                        color: '#0b1b36',
                        fontWeight: 900,
                        textTransform: 'none',
                        px: 2.8,
                        '&:hover': { backgroundColor: '#ffad47' }
                    }}
                >
                    {selectedIds.length > 0
                        ? `Assistir juntos (${selectedIds.length + 1} pessoas)`
                        : 'Selecione amigos acima'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default WatchRoomManager;
