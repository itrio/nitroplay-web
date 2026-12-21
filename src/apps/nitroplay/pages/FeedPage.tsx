import Add from '@mui/icons-material/Add';
import ChatBubbleOutline from '@mui/icons-material/ChatBubbleOutline';
import Group from '@mui/icons-material/Group';
import Place from '@mui/icons-material/Place';
import Send from '@mui/icons-material/Send';
import Star from '@mui/icons-material/Star';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useApi } from 'hooks/useApi';

import { formatDateTimeBr, formatRelativeDate, nitroPlayApi, resolveServerAssetUrl } from '../api';
import NitroPlayShell from '../components/NitroPlayShell';
import StarRating from '../components/StarRating';
import WatchSessionModal from '../components/WatchSessionModal';
import type { ActivityFeedItem, UserSummary } from '../types';

const REACTIONS = [ '❤️', '🔥', '😂', '🤯', '👏' ];

const TYPE_FILTERS = [
    { key: 'all', label: 'Tudo' },
    { key: 'watch_session', label: 'Assistidos' },
    { key: 'rating', label: 'Avaliações' },
    { key: 'request', label: 'Pedidos' },
    { key: 'request_available', label: 'Chegou na NitroPlay' }
];

const FeedPage: React.FC = () => {
    const { user } = useApi();
    const navigate = useNavigate();

    const [ items, setItems ] = useState<ActivityFeedItem[]>([]);
    const [ users, setUsers ] = useState<UserSummary[]>([]);
    const [ typeFilter, setTypeFilter ] = useState<string>('all');
    const [ userFilter, setUserFilter ] = useState<string>('');
    const [ loading, setLoading ] = useState<boolean>(true);
    const [ modalOpen, setModalOpen ] = useState<boolean>(false);
    const [ revealedSpoilers, setRevealedSpoilers ] = useState<Record<string, boolean>>({});
    const [ commentDrafts, setCommentDrafts ] = useState<Record<string, string>>({});
    const [ commentSpoilers, setCommentSpoilers ] = useState<Record<string, boolean>>({});

    const currentUserNorm = user && user.Id ? user.Id.replace(/-/g, '').toLowerCase() : '';

    const loadFeed = useCallback(async () => {
        setLoading(true);
        try {
            const [ feedRes, usersRes ] = await Promise.all([
                nitroPlayApi.getFeed({
                    type: typeFilter,
                    userId: userFilter || undefined,
                    limit: 30
                }),
                nitroPlayApi.getUsers()
            ]);
            setItems(feedRes || []);
            setUsers(usersRes || []);
        } catch {
            // ignore
        } finally {
            setLoading(false);
        }
    }, [ typeFilter, userFilter ]);

    useEffect(() => {
        loadFeed();
    }, [ loadFeed ]);

    const handleReaction = async (eventId: string, emoji: string) => {
        try {
            const counts = await nitroPlayApi.toggleReaction(eventId, emoji);
            setItems(prev => prev.map(ev => {
                if (ev.id !== eventId) return ev;
                const nextMy = ev.myReaction === emoji ? undefined : emoji;
                return { ...ev, reactionCounts: counts, myReaction: nextMy };
            }));
        } catch {
            // ignore
        }
    };

    const handleAddComment = async (eventId: string) => {
        const body = (commentDrafts[eventId] || '').trim();
        if (!body) return;
        const hasSpoiler = Boolean(commentSpoilers[eventId]);
        try {
            const created = await nitroPlayApi.addComment(eventId, body, hasSpoiler);
            setItems(prev => prev.map(ev => (
                ev.id === eventId
                    ? { ...ev, comments: [ ...ev.comments, created ] }
                    : ev
            )));
            setCommentDrafts(prev => ({ ...prev, [eventId]: '' }));
            setCommentSpoilers(prev => ({ ...prev, [eventId]: false }));
        } catch {
            // ignore
        }
    };

    const toggleSpoiler = (key: string) => {
        setRevealedSpoilers(prev => ({ ...prev, [key]: !prev[key] }));
    };

    return (
        <NitroPlayShell
            rightAction={
                <Button
                    variant='contained'
                    size='small'
                    startIcon={<Add />}
                    onClick={() => setModalOpen(true)}
                    sx={{
                        backgroundColor: '#ff9b26',
                        color: '#0b1b36',
                        fontWeight: 800,
                        textTransform: 'none',
                        borderRadius: '10px',
                        '&:hover': { backgroundColor: '#ffad47' }
                    }}
                >
                    Registrar filme / série
                </Button>
            }
        >
            {/* Filters */}
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }} justifyContent='space-between' sx={{ mb: 2.5 }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
                    {TYPE_FILTERS.map(f => (
                        <Chip
                            key={f.key}
                            label={f.label}
                            onClick={() => setTypeFilter(f.key)}
                            variant={typeFilter === f.key ? 'filled' : 'outlined'}
                            sx={{
                                fontWeight: typeFilter === f.key ? 700 : 500,
                                color: typeFilter === f.key ? '#0b1b36' : '#d6e5f5',
                                backgroundColor: typeFilter === f.key ? '#3c99d4' : 'rgba(255,255,255,0.04)',
                                borderColor: 'rgba(60,153,212,0.35)'
                            }}
                        />
                    ))}
                </Box>

                {users.length > 0 && (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8, alignItems: 'center' }}>
                        <Chip
                            size='small'
                            label='Todos os amigos'
                            onClick={() => setUserFilter('')}
                            variant={!userFilter ? 'filled' : 'outlined'}
                            sx={{
                                color: !userFilter ? '#0b1b36' : '#c6daef',
                                backgroundColor: !userFilter ? '#ff9b26' : 'transparent',
                                borderColor: 'rgba(255,155,38,0.4)'
                            }}
                        />
                        {users.map(u => (
                            <Chip
                                key={u.id}
                                size='small'
                                avatar={<Avatar src={resolveServerAssetUrl(u.avatarUrl)}>{u.name.charAt(0).toUpperCase()}</Avatar>}
                                label={u.name}
                                onClick={() => setUserFilter(u.id)}
                                variant={userFilter === u.id ? 'filled' : 'outlined'}
                                sx={{
                                    color: userFilter === u.id ? '#0b1b36' : '#c6daef',
                                    backgroundColor: userFilter === u.id ? '#ff9b26' : 'transparent',
                                    borderColor: 'rgba(255,255,255,0.2)'
                                }}
                            />
                        ))}
                    </Box>
                )}
            </Stack>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress sx={{ color: '#ff9b26' }} />
                </Box>
            ) : items.length === 0 ? (
                <Box className='np-card' sx={{ textAlign: 'center', py: 6 }}>
                    <Typography variant='h6' sx={{ fontWeight: 800, mb: 1 }}>
                        O feed da galera ainda está tranquilo 🍿
                    </Typography>
                    <Typography variant='body2' sx={{ color: '#9ab6d6', mb: 2.5 }}>
                        Registre o último filme que você assistiu (sozinho ou com amigos) ou peça um título novo em Descobrir!
                    </Typography>
                    <Stack direction='row' spacing={1.5} justifyContent='center'>
                        <Button
                            variant='contained'
                            onClick={() => setModalOpen(true)}
                            sx={{ backgroundColor: '#ff9b26', color: '#0b1b36', fontWeight: 800, textTransform: 'none' }}
                        >
                            Registrar primeiro filme
                        </Button>
                        <Button
                            variant='outlined'
                            component={Link}
                            to='/nitroplay/discover'
                            sx={{ borderColor: '#3c99d4', color: '#8fd3ff', textTransform: 'none' }}
                        >
                            Explorar & Pedir
                        </Button>
                    </Stack>
                </Box>
            ) : (
                <Stack spacing={2.2}>
                    {items.map(ev => {
                        const session = ev.session;
                        const media = ev.media;
                        const myParticipant = session
                            ? session.participants.find(p => p.user.id.replace(/-/g, '').toLowerCase() === currentUserNorm)
                            : undefined;
                        const actorParticipant = session
                            ? session.participants.find(p => p.user.id === ev.actor.id)
                            : undefined;
                        const needsMyRating = Boolean(myParticipant && myParticipant.status === 'pending_rating');

                        return (
                            <Box key={ev.id} className='np-card'>
                                {/* Header */}
                                <Stack direction='row' alignItems='center' justifyContent='space-between' sx={{ mb: 1.5 }}>
                                    <Stack direction='row' alignItems='center' spacing={1.3}>
                                        <Link to={`/nitroplay/profile/${ev.actor.id}`} style={{ textDecoration: 'none' }}>
                                            <Avatar
                                                src={resolveServerAssetUrl(ev.actor.avatarUrl)}
                                                sx={{ width: 40, height: 40, border: '2px solid #3c99d4' }}
                                            >
                                                {ev.actor.name.charAt(0).toUpperCase()}
                                            </Avatar>
                                        </Link>
                                        <Box>
                                            <Typography variant='body2' sx={{ color: '#e3eefc' }}>
                                                <Link
                                                    to={`/nitroplay/profile/${ev.actor.id}`}
                                                    style={{ color: '#fff', fontWeight: 800, textDecoration: 'none' }}
                                                >
                                                    {ev.actor.name}
                                                </Link>{' '}
                                                {ev.eventType === 'watch_session' && (session && session.isGroupSession ? 'assistiu em grupo' : 'assistiu')}
                                                {ev.eventType === 'rating' && 'avaliou a sessão compartilhada'}
                                                {ev.eventType === 'request' && 'fez um pedido na NitroPlay'}
                                                {ev.eventType === 'request_available' && 'adicionou um pedido à biblioteca! 🎉'}
                                            </Typography>
                                            <Typography variant='caption' sx={{ color: '#7f9ec2' }}>
                                                {formatRelativeDate(ev.createdAtUtc)}
                                            </Typography>
                                        </Box>
                                    </Stack>

                                    {session && (
                                        <Button
                                            size='small'
                                            component={Link}
                                            to={`/nitroplay/session/${session.id}`}
                                            sx={{ textTransform: 'none', color: '#8fd3ff', fontSize: '0.78rem' }}
                                        >
                                            Ver sessão
                                        </Button>
                                    )}
                                </Stack>

                                {/* Media & Session body */}
                                {media && (
                                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', mb: 1.5 }}>
                                        {media.posterUrl && (
                                            <Box
                                                component='img'
                                                src={resolveServerAssetUrl(media.posterUrl)}
                                                alt={media.title}
                                                onClick={() => navigate(`/nitroplay/title/${media.mediaType}/${media.tmdbId}`)}
                                                sx={{
                                                    width: { xs: 74, sm: 92 },
                                                    height: { xs: 110, sm: 138 },
                                                    borderRadius: 2,
                                                    objectFit: 'cover',
                                                    cursor: 'pointer',
                                                    flexShrink: 0,
                                                    border: '1px solid rgba(255,255,255,0.12)'
                                                }}
                                            />
                                        )}

                                        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                            <Typography
                                                variant='h6'
                                                onClick={() => navigate(`/nitroplay/title/${media.mediaType}/${media.tmdbId}`)}
                                                sx={{ fontWeight: 800, cursor: 'pointer', lineHeight: 1.2, '&:hover': { color: '#ff9b26' } }}
                                            >
                                                {media.title}
                                                {media.releaseYear ? (
                                                    <Box component='span' sx={{ color: '#8faac9', fontWeight: 500, fontSize: '0.95rem', ml: 1 }}>
                                                        ({media.releaseYear})
                                                    </Box>
                                                ) : null}
                                            </Typography>

                                            {session && (
                                                <Stack direction='row' flexWrap='wrap' gap={0.8} sx={{ mt: 0.8 }}>
                                                    <Chip
                                                        size='small'
                                                        label={formatDateTimeBr(session.watchedAtUtc)}
                                                        sx={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#d8e6f8', fontSize: '0.73rem' }}
                                                    />
                                                    {session.location && (
                                                        <Chip
                                                            size='small'
                                                            icon={<Place sx={{ fontSize: '15px !important', color: '#ff9b26 !important' }} />}
                                                            label={session.location}
                                                            sx={{ backgroundColor: 'rgba(255,155,38,0.14)', color: '#ffcf86', fontSize: '0.73rem' }}
                                                        />
                                                    )}
                                                    {session.isRewatch && (
                                                        <Chip
                                                            size='small'
                                                            label='Reassistido'
                                                            sx={{ backgroundColor: 'rgba(60,153,212,0.2)', color: '#8fd3ff', fontSize: '0.73rem' }}
                                                        />
                                                    )}
                                                </Stack>
                                            )}

                                            {/* Group watch companions */}
                                            {session && session.participants.length > 1 && (
                                                <Box sx={{ mt: 1.2, p: 1.1, borderRadius: 2, backgroundColor: 'rgba(60,153,212,0.1)', border: '1px solid rgba(60,153,212,0.22)' }}>
                                                    <Typography variant='caption' sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: '#8fd3ff', fontWeight: 700, mb: 0.6 }}>
                                                        <Group fontSize='inherit' /> Assistiram juntos ({session.participants.length}):
                                                    </Typography>
                                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
                                                        {session.participants.map(p => (
                                                            <Chip
                                                                key={p.user.id}
                                                                size='small'
                                                                avatar={<Avatar src={resolveServerAssetUrl(p.user.avatarUrl)}>{p.user.name.charAt(0).toUpperCase()}</Avatar>}
                                                                label={p.rating ? `${p.user.name} · ${p.rating}★` : p.status === 'pending_rating' ? `${p.user.name} (aguardando nota)` : p.user.name}
                                                                onClick={() => navigate(`/nitroplay/profile/${p.user.id}`)}
                                                                sx={{
                                                                    backgroundColor: p.rating ? 'rgba(255,155,38,0.2)' : 'rgba(255,255,255,0.06)',
                                                                    color: '#fff',
                                                                    fontSize: '0.74rem'
                                                                }}
                                                            />
                                                        ))}
                                                    </Box>
                                                </Box>
                                            )}

                                            {/* Rating & Review */}
                                            {actorParticipant && (actorParticipant.rating || actorParticipant.reviewText) && (
                                                <Box sx={{ mt: 1.2 }}>
                                                    {actorParticipant.rating ? (
                                                        <StarRating value={actorParticipant.rating} readOnly size='medium' />
                                                    ) : null}
                                                    {actorParticipant.reviewText && (
                                                        <Box sx={{ mt: 0.6 }}>
                                                            {actorParticipant.hasSpoiler && !revealedSpoilers[ev.id] ? (
                                                                <Button
                                                                    size='small'
                                                                    variant='outlined'
                                                                    color='warning'
                                                                    onClick={() => toggleSpoiler(ev.id)}
                                                                    sx={{ textTransform: 'none', fontSize: '0.76rem' }}
                                                                >
                                                                    ⚠️ Contém spoiler — clique para revelar
                                                                </Button>
                                                            ) : (
                                                                <Typography variant='body2' sx={{ color: '#dbe8f7', whiteSpace: 'pre-wrap' }}>
                                                                    “{actorParticipant.reviewText}”
                                                                </Typography>
                                                            )}
                                                        </Box>
                                                    )}
                                                </Box>
                                            )}

                                            {/* CTA if current user was tagged and hasn't rated yet! */}
                                            {needsMyRating && session && (
                                                <Button
                                                    variant='contained'
                                                    size='small'
                                                    startIcon={<Star />}
                                                    component={Link}
                                                    to={`/nitroplay/session/${session.id}`}
                                                    sx={{
                                                        mt: 1.3,
                                                        backgroundColor: '#ff9b26',
                                                        color: '#0b1b36',
                                                        fontWeight: 800,
                                                        textTransform: 'none',
                                                        '&:hover': { backgroundColor: '#ffad47' }
                                                    }}
                                                >
                                                    Você assistiu junto! Dar sua nota agora
                                                </Button>
                                            )}

                                            {/* Request info */}
                                            {ev.request && (
                                                <Box sx={{ mt: 1 }}>
                                                    {ev.request.note && (
                                                        <Typography variant='body2' sx={{ color: '#c6daef', fontStyle: 'italic', mb: 0.8 }}>
                                                            “{ev.request.note}”
                                                        </Typography>
                                                    )}
                                                    <Stack direction='row' spacing={1} alignItems='center'>
                                                        <Chip
                                                            size='small'
                                                            label={
                                                                ev.request.status === 'available'
                                                                    ? 'Disponível na NitroPlay'
                                                                    : ev.request.status === 'approved'
                                                                        ? 'Aprovado'
                                                                        : `Pendente · ${ev.request.voteCount} voto(s)`
                                                            }
                                                            sx={{
                                                                backgroundColor: ev.request.status === 'available' ? '#2ee58d' : '#ff9b26',
                                                                color: '#0b1b36',
                                                                fontWeight: 800
                                                            }}
                                                        />
                                                        {media.isAvailableInLibrary && media.jellyfinItemId && (
                                                            <Button
                                                                size='small'
                                                                variant='outlined'
                                                                component={Link}
                                                                to={`/details?id=${media.jellyfinItemId}`}
                                                                sx={{ textTransform: 'none', borderColor: '#2ee58d', color: '#2ee58d' }}
                                                            >
                                                                Assistir agora
                                                            </Button>
                                                        )}
                                                    </Stack>
                                                </Box>
                                            )}
                                        </Box>
                                    </Box>
                                )}

                                {/* Reactions bar */}
                                <Stack direction='row' spacing={0.7} alignItems='center' flexWrap='wrap' sx={{ pt: 1, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                                    {REACTIONS.map(emoji => {
                                        const count = (ev.reactionCounts && ev.reactionCounts[emoji]) || 0;
                                        const active = ev.myReaction === emoji;
                                        return (
                                            <Chip
                                                key={emoji}
                                                size='small'
                                                label={count > 0 ? `${emoji} ${count}` : emoji}
                                                onClick={() => handleReaction(ev.id, emoji)}
                                                sx={{
                                                    cursor: 'pointer',
                                                    backgroundColor: active ? 'rgba(255,155,38,0.28)' : 'rgba(255,255,255,0.05)',
                                                    border: active ? '1px solid #ff9b26' : '1px solid transparent',
                                                    color: '#fff',
                                                    '&:hover': { backgroundColor: 'rgba(60,153,212,0.22)' }
                                                }}
                                            />
                                        );
                                    })}
                                    <Typography variant='caption' sx={{ ml: 'auto', color: '#8faac9', display: 'flex', alignItems: 'center', gap: 0.4 }}>
                                        <ChatBubbleOutline sx={{ fontSize: 15 }} /> {ev.comments.length} comentário(s)
                                    </Typography>
                                </Stack>

                                {/* Comments list */}
                                {ev.comments.length > 0 && (
                                    <Stack spacing={1} sx={{ mt: 1.4, pl: 1.5, borderLeft: '2px solid rgba(60,153,212,0.3)' }}>
                                        {ev.comments.map(c => {
                                            const spKey = `c_${c.id}`;
                                            return (
                                                <Box key={c.id} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                                                    <Avatar src={resolveServerAssetUrl(c.user.avatarUrl)} sx={{ width: 26, height: 26, fontSize: 12 }}>
                                                        {c.user.name.charAt(0).toUpperCase()}
                                                    </Avatar>
                                                    <Box>
                                                        <Typography variant='caption' sx={{ fontWeight: 700, color: '#fff' }}>
                                                            {c.user.name}
                                                            <Box component='span' sx={{ color: '#7895b8', fontWeight: 400, ml: 0.8 }}>
                                                                {formatRelativeDate(c.createdAtUtc)}
                                                            </Box>
                                                        </Typography>
                                                        {c.hasSpoiler && !revealedSpoilers[spKey] ? (
                                                            <Typography
                                                                variant='caption'
                                                                onClick={() => toggleSpoiler(spKey)}
                                                                sx={{ display: 'block', color: '#ffba52', cursor: 'pointer' }}
                                                            >
                                                                ⚠️ [Spoiler oculto — clique para ler]
                                                            </Typography>
                                                        ) : (
                                                            <Typography variant='body2' sx={{ color: '#d6e5f5', fontSize: '0.84rem' }}>
                                                                {c.body}
                                                            </Typography>
                                                        )}
                                                    </Box>
                                                </Box>
                                            );
                                        })}
                                    </Stack>
                                )}

                                {/* Add comment input */}
                                <Stack direction='row' spacing={1} alignItems='center' sx={{ mt: 1.4 }}>
                                    <TextField
                                        fullWidth
                                        size='small'
                                        placeholder='Comentar...'
                                        value={commentDrafts[ev.id] || ''}
                                        onChange={e => setCommentDrafts(prev => ({ ...prev, [ev.id]: e.target.value }))}
                                        onKeyDown={e => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleAddComment(ev.id);
                                            }
                                        }}
                                    />
                                    <FormControlLabel
                                        sx={{ mr: 0 }}
                                        control={
                                            <Switch
                                                size='small'
                                                color='warning'
                                                checked={Boolean(commentSpoilers[ev.id])}
                                                onChange={e => setCommentSpoilers(prev => ({ ...prev, [ev.id]: e.target.checked }))}
                                            />
                                        }
                                        label={<Typography variant='caption' sx={{ color: '#9ab6d6' }}>Spoiler</Typography>}
                                    />
                                    <IconButton
                                        size='small'
                                        onClick={() => handleAddComment(ev.id)}
                                        sx={{ color: '#ff9b26' }}
                                    >
                                        <Send fontSize='small' />
                                    </IconButton>
                                </Stack>
                            </Box>
                        );
                    })}
                </Stack>
            )}

            <WatchSessionModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                onSaved={() => loadFeed()}
            />
        </NitroPlayShell>
    );
};

export default FeedPage;
