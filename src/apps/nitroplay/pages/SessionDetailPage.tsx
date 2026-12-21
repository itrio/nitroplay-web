import Favorite from '@mui/icons-material/Favorite';
import FavoriteBorder from '@mui/icons-material/FavoriteBorder';
import Group from '@mui/icons-material/Group';
import Place from '@mui/icons-material/Place';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { useApi } from 'hooks/useApi';

import { formatDateTimeBr, nitroPlayApi, resolveServerAssetUrl } from '../api';
import NitroPlayShell from '../components/NitroPlayShell';
import StarRating from '../components/StarRating';
import type { WatchSession } from '../types';

const SessionDetailPage: React.FC = () => {
    const { sessionId = '' } = useParams();
    const { user } = useApi();
    const currentUserNorm = user && user.Id ? user.Id.replace(/-/g, '').toLowerCase() : '';

    const [ session, setSession ] = useState<WatchSession | null>(null);
    const [ loading, setLoading ] = useState(true);
    const [ rating, setRating ] = useState<number | undefined>(undefined);
    const [ reviewText, setReviewText ] = useState<string>('');
    const [ hasSpoiler, setHasSpoiler ] = useState<boolean>(false);
    const [ liked, setLiked ] = useState<boolean>(false);
    const [ saving, setSaving ] = useState(false);
    const [ savedMsg, setSavedMsg ] = useState<string | null>(null);

    const loadSession = useCallback(async () => {
        if (!sessionId) return;
        setLoading(true);
        try {
            const s = await nitroPlayApi.getSession(sessionId);
            setSession(s);
            const me = s.participants.find(p => p.user.id.replace(/-/g, '').toLowerCase() === currentUserNorm);
            if (me) {
                setRating(me.rating);
                setReviewText(me.reviewText || '');
                setHasSpoiler(Boolean(me.hasSpoiler));
                setLiked(Boolean(me.liked));
            }
        } catch {
            // ignore
        } finally {
            setLoading(false);
        }
    }, [ sessionId, currentUserNorm ]);

    useEffect(() => {
        loadSession();
    }, [ loadSession ]);

    const myParticipant = session
        ? session.participants.find(p => p.user.id.replace(/-/g, '').toLowerCase() === currentUserNorm)
        : undefined;

    const handleSaveMyRating = async () => {
        if (!session) return;
        setSaving(true);
        setSavedMsg(null);
        try {
            const updated = await nitroPlayApi.rateSession(session.id, {
                rating,
                reviewText: reviewText.trim() || undefined,
                hasSpoiler,
                liked
            });
            setSession(updated);
            setSavedMsg('Sua avaliação foi salva e publicada no feed da galera! 🎉');
        } catch {
            setSavedMsg('Erro ao salvar sua avaliação.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <NitroPlayShell>
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
                    <CircularProgress sx={{ color: '#ff9b26' }} />
                </Box>
            ) : !session ? (
                <Box className='np-card' sx={{ textAlign: 'center', py: 6 }}>
                    <Typography variant='h6'>Sessão não encontrada.</Typography>
                </Box>
            ) : (
                <Stack spacing={3}>
                    {/* Memory card */}
                    <Box className='np-card'>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems={{ xs: 'center', sm: 'flex-start' }}>
                            {session.media.posterUrl && (
                                <Link
                                    to={`/nitroplay/title/${session.media.mediaType}/${session.media.tmdbId}`}
                                    style={{ flexShrink: 0, textDecoration: 'none' }}
                                >
                                    <Box
                                        component='img'
                                        src={resolveServerAssetUrl(session.media.posterUrl)}
                                        alt={session.media.title}
                                        sx={{ width: 130, height: 195, borderRadius: 2.5, objectFit: 'cover', display: 'block' }}
                                    />
                                </Link>
                            )}
                            <Box sx={{ flexGrow: 1 }}>
                                <Typography variant='overline' sx={{ color: '#ff9b26', fontWeight: 800 }}>
                                    {session.isGroupSession ? '👥 SESSÃO ASSISTIMOS JUNTOS' : '🎬 REGISTRO NO DIÁRIO'}
                                </Typography>
                                <Typography variant='h4' sx={{ fontWeight: 900, mb: 1 }}>
                                    <Link
                                        to={`/nitroplay/title/${session.media.mediaType}/${session.media.tmdbId}`}
                                        style={{ color: '#fff', textDecoration: 'none' }}
                                    >
                                        {session.media.title}
                                    </Link>
                                </Typography>

                                <Stack direction='row' spacing={1} flexWrap='wrap' sx={{ mb: 1.5 }}>
                                    <Chip label={`📅 ${formatDateTimeBr(session.watchedAtUtc)}`} sx={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff' }} />
                                    {session.location && (
                                        <Chip
                                            icon={<Place sx={{ color: '#ff9b26 !important' }} />}
                                            label={session.location}
                                            sx={{ backgroundColor: 'rgba(255,155,38,0.16)', color: '#ffcf86', fontWeight: 700 }}
                                        />
                                    )}
                                    <Chip
                                        icon={<Group sx={{ color: '#8fd3ff !important' }} />}
                                        label={`${session.participants.length} participante(s)`}
                                        sx={{ backgroundColor: 'rgba(60,153,212,0.2)', color: '#8fd3ff' }}
                                    />
                                </Stack>

                                <Typography variant='body2' sx={{ color: '#9ab6d6' }}>
                                    Registrado por <strong>{session.creator.name}</strong>
                                </Typography>
                            </Box>
                        </Stack>
                    </Box>

                    {/* Rating form if current user is a participant */}
                    {myParticipant && (
                        <Box className='np-card' sx={{ borderColor: 'rgba(255,155,38,0.55)' }}>
                            <Typography variant='h6' sx={{ fontWeight: 800, color: '#ff9b26', mb: 1 }}>
                                {myParticipant.status === 'pending_rating'
                                    ? '⭐ Você assistiu junto! Qual nota você dá?'
                                    : '✏️ Atualizar sua avaliação desta sessão'}
                            </Typography>

                            {savedMsg && <Alert severity='success' sx={{ mb: 2 }}>{savedMsg}</Alert>}

                            <Stack direction='row' spacing={2} alignItems='center' flexWrap='wrap' sx={{ mb: 2 }}>
                                <StarRating value={rating} onChange={setRating} size='large' />
                                <Chip
                                    icon={liked ? <Favorite sx={{ color: '#ff5277 !important' }} /> : <FavoriteBorder />}
                                    label={liked ? 'Amei!' : 'Curtir'}
                                    onClick={() => setLiked(v => !v)}
                                    variant={liked ? 'filled' : 'outlined'}
                                    sx={{
                                        backgroundColor: liked ? 'rgba(255,82,119,0.25)' : 'transparent',
                                        borderColor: liked ? '#ff5277' : 'rgba(255,255,255,0.22)',
                                        color: '#fff'
                                    }}
                                />
                            </Stack>

                            <TextField
                                fullWidth
                                multiline
                                rows={3}
                                label='Seu comentário sobre o filme/série'
                                placeholder='Conte para os amigos o que você achou!'
                                value={reviewText}
                                onChange={e => setReviewText(e.target.value)}
                                sx={{ mb: 1.5 }}
                            />

                            <Stack direction='row' alignItems='center' justifyContent='space-between' flexWrap='wrap' gap={1}>
                                <FormControlLabel
                                    control={<Switch color='warning' checked={hasSpoiler} onChange={e => setHasSpoiler(e.target.checked)} />}
                                    label={<Typography variant='caption'>Contém spoiler</Typography>}
                                />
                                <Button
                                    variant='contained'
                                    onClick={handleSaveMyRating}
                                    disabled={saving}
                                    sx={{
                                        backgroundColor: '#ff9b26',
                                        color: '#0b1b36',
                                        fontWeight: 800,
                                        textTransform: 'none',
                                        px: 3
                                    }}
                                >
                                    {saving ? <CircularProgress size={20} color='inherit' /> : 'Salvar minha avaliação'}
                                </Button>
                            </Stack>
                        </Box>
                    )}

                    {/* Participants evaluations */}
                    <Box className='np-card'>
                        <Typography variant='h6' sx={{ fontWeight: 800, mb: 2 }}>
                            Quem estava assistindo ({session.participants.length})
                        </Typography>
                        <Stack spacing={1.5}>
                            {session.participants.map(p => (
                                <Box
                                    key={p.user.id}
                                    sx={{
                                        p: 1.8,
                                        borderRadius: 2,
                                        backgroundColor: 'rgba(255,255,255,0.04)',
                                        border: '1px solid rgba(255,255,255,0.08)'
                                    }}
                                >
                                    <Stack direction='row' alignItems='center' justifyContent='space-between' flexWrap='wrap' gap={1}>
                                        <Stack direction='row' alignItems='center' spacing={1.2}>
                                            <Link to={`/nitroplay/profile/${p.user.id}`} style={{ textDecoration: 'none' }}>
                                                <Avatar src={resolveServerAssetUrl(p.user.avatarUrl)}>
                                                    {p.user.name.charAt(0).toUpperCase()}
                                                </Avatar>
                                            </Link>
                                            <Box>
                                                <Typography variant='subtitle2' sx={{ fontWeight: 800 }}>
                                                    {p.user.name}
                                                </Typography>
                                                <Typography variant='caption' sx={{ color: p.status === 'pending_rating' ? '#ffba52' : '#7fd8a6' }}>
                                                    {p.status === 'pending_rating' ? 'Aguardando avaliação...' : 'Confirmado no diário'}
                                                </Typography>
                                            </Box>
                                        </Stack>
                                        {p.rating ? <StarRating value={p.rating} readOnly /> : null}
                                    </Stack>
                                    {p.reviewText && (
                                        <Typography
                                            variant='body2'
                                            sx={{ color: '#dbe8f7', mt: 1, whiteSpace: 'pre-wrap' }}
                                            className={p.hasSpoiler ? 'np-spoiler-blur' : undefined}
                                        >
                                            “{p.reviewText}”
                                        </Typography>
                                    )}
                                </Box>
                            ))}
                        </Stack>
                    </Box>
                </Stack>
            )}
        </NitroPlayShell>
    );
};

export default SessionDetailPage;
