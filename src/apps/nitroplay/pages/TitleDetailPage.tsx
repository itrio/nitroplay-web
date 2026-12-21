import AddCircleOutline from '@mui/icons-material/AddCircleOutline';
import Bookmark from '@mui/icons-material/Bookmark';
import BookmarkBorder from '@mui/icons-material/BookmarkBorder';
import Group from '@mui/icons-material/Group';
import Place from '@mui/icons-material/Place';
import PlayArrow from '@mui/icons-material/PlayArrow';
import PlaylistAdd from '@mui/icons-material/PlaylistAdd';
import Star from '@mui/icons-material/Star';
import ThumbUp from '@mui/icons-material/ThumbUp';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { formatDateTimeBr, nitroPlayApi, resolveServerAssetUrl } from '../api';
import NitroPlayShell from '../components/NitroPlayShell';
import StarRating from '../components/StarRating';
import WatchSessionModal from '../components/WatchSessionModal';
import type { CatalogDetail, CustomList } from '../types';

const TitleDetailPage: React.FC = () => {
    const { mediaType = 'movie', tmdbId = '0' } = useParams();
    const navigate = useNavigate();

    const [ detail, setDetail ] = useState<CatalogDetail | null>(null);
    const [ loading, setLoading ] = useState(true);
    const [ modalOpen, setModalOpen ] = useState(false);
    const [ myLists, setMyLists ] = useState<CustomList[]>([]);
    const [ listAnchor, setListAnchor ] = useState<HTMLElement | null>(null);
    const [ toast, setToast ] = useState<string | null>(null);

    const parsedId = parseInt(tmdbId, 10) || 0;

    const loadDetail = useCallback(async () => {
        if (parsedId <= 0) return;
        setLoading(true);
        try {
            const [ d, ls ] = await Promise.all([
                nitroPlayApi.getCatalogDetail(mediaType, parsedId),
                nitroPlayApi.getLists()
            ]);
            setDetail(d);
            setMyLists(ls || []);
        } catch {
            // ignore
        } finally {
            setLoading(false);
        }
    }, [ mediaType, parsedId ]);

    useEffect(() => {
        loadDetail();
    }, [ loadDetail ]);

    const handleRequestOrVote = async () => {
        if (!detail) return;
        try {
            if (detail.media.activeRequest) {
                await nitroPlayApi.toggleRequestVote(detail.media.activeRequest.id);
                setToast('Voto atualizado!');
            } else {
                const note = window.prompt('Alguma observação para o pedido? (opcional)') || '';
                await nitroPlayApi.createOrVoteRequest(detail.media.tmdbId, detail.media.mediaType, note.trim() || undefined);
                setToast('Pedido enviado na NitroPlay!');
            }
            loadDetail();
        } catch {
            setToast('Não foi possível processar o pedido.');
        }
    };

    const handleToggleWatchlist = async () => {
        if (!detail) return;
        try {
            const res = await nitroPlayApi.toggleWatchlist(detail.media.mediaType, detail.media.tmdbId);
            setDetail(prev => (prev ? { ...prev, inMyWatchlist: res.inWatchlist } : prev));
            setToast(res.inWatchlist ? 'Adicionado em Quero Ver!' : 'Removido de Quero Ver.');
        } catch {
            // ignore
        }
    };

    const handleAddToList = async (listId: string, listTitle: string) => {
        setListAnchor(null);
        if (!detail) return;
        try {
            await nitroPlayApi.addItemToList(listId, detail.media.tmdbId, detail.media.mediaType);
            setToast(`Adicionado à lista "${listTitle}"!`);
        } catch {
            setToast('Erro ao adicionar à lista.');
        }
    };

    return (
        <NitroPlayShell>
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
                    <CircularProgress sx={{ color: '#ff9b26' }} />
                </Box>
            ) : !detail ? (
                <Box className='np-card' sx={{ textAlign: 'center', py: 6 }}>
                    <Typography variant='h6'>Título não encontrado.</Typography>
                </Box>
            ) : (
                <>
                    {/* Hero backdrop */}
                    <Box
                        sx={{
                            position: 'relative',
                            borderRadius: 4,
                            overflow: 'hidden',
                            mb: 3,
                            border: '1px solid rgba(60,153,212,0.28)',
                            background: detail.media.backdropUrl
                                ? `linear-gradient(180deg, rgba(11,27,54,0.72), rgba(9,21,41,0.98)), url(${resolveServerAssetUrl(detail.media.backdropUrl)}) center/cover no-repeat`
                                : 'linear-gradient(135deg, #102548, #091529)',
                            p: { xs: 2.5, md: 4 }
                        }}
                    >
                        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ xs: 'center', md: 'flex-start' }}>
                            {detail.media.posterUrl && (
                                <Box
                                    component='img'
                                    src={resolveServerAssetUrl(detail.media.posterUrl)}
                                    alt={detail.media.title}
                                    sx={{
                                        width: { xs: 160, md: 220 },
                                        height: { xs: 240, md: 330 },
                                        borderRadius: 3,
                                        objectFit: 'cover',
                                        boxShadow: '0 14px 36px rgba(0,0,0,0.6)',
                                        flexShrink: 0
                                    }}
                                />
                            )}

                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                <Typography variant='h4' sx={{ fontWeight: 900, color: '#fff', lineHeight: 1.15 }}>
                                    {detail.media.title}
                                    {detail.media.releaseYear && (
                                        <Box component='span' sx={{ color: '#9ab6d6', fontWeight: 500, ml: 1.2, fontSize: '1.5rem' }}>
                                            ({detail.media.releaseYear})
                                        </Box>
                                    )}
                                </Typography>

                                {detail.tagline && (
                                    <Typography variant='subtitle1' sx={{ color: '#ffba52', fontStyle: 'italic', mt: 0.6 }}>
                                        “{detail.tagline}”
                                    </Typography>
                                )}

                                <Stack direction='row' spacing={1} flexWrap='wrap' sx={{ mt: 1.5, mb: 2 }}>
                                    <Chip
                                        size='small'
                                        label={detail.media.mediaType === 'tv' ? 'Série' : 'Filme'}
                                        sx={{ backgroundColor: 'rgba(60,153,212,0.28)', color: '#fff', fontWeight: 700 }}
                                    />
                                    {detail.media.runtimeMinutes && (
                                        <Chip
                                            size='small'
                                            label={`${detail.media.runtimeMinutes} min`}
                                            sx={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#d8e6f8' }}
                                        />
                                    )}
                                    {detail.numberOfSeasons && (
                                        <Chip
                                            size='small'
                                            label={`${detail.numberOfSeasons} temporada(s)`}
                                            sx={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#d8e6f8' }}
                                        />
                                    )}
                                    {detail.media.tmdbRating && (
                                        <Chip
                                            size='small'
                                            icon={<Star sx={{ color: '#ff9b26 !important', fontSize: 16 }} />}
                                            label={`TMDB ${detail.media.tmdbRating.toFixed(1)}`}
                                            sx={{ backgroundColor: 'rgba(11,27,54,0.8)', color: '#fff', border: '1px solid rgba(255,155,38,0.4)' }}
                                        />
                                    )}
                                    {detail.media.friendsAverageRating && (
                                        <Chip
                                            size='small'
                                            icon={<Group sx={{ color: '#0b1b36 !important', fontSize: 16 }} />}
                                            label={`Amigos ${detail.media.friendsAverageRating.toFixed(1)}/5 (${detail.media.friendsWatchedCount})`}
                                            sx={{ backgroundColor: '#ff9b26', color: '#0b1b36', fontWeight: 800 }}
                                        />
                                    )}
                                    {detail.media.genres && detail.media.genres.map(g => (
                                        <Chip key={g} size='small' label={g} variant='outlined' sx={{ color: '#c6daef', borderColor: 'rgba(255,255,255,0.22)' }} />
                                    ))}
                                </Stack>

                                {detail.media.overview && (
                                    <Typography variant='body1' sx={{ color: '#dbe8f7', lineHeight: 1.6, mb: 2.5 }}>
                                        {detail.media.overview}
                                    </Typography>
                                )}

                                {/* Action Buttons */}
                                <Stack direction='row' spacing={1.2} flexWrap='wrap' useFlexGap>
                                    {detail.media.isAvailableInLibrary && detail.media.jellyfinItemId ? (
                                        <Button
                                            variant='contained'
                                            startIcon={<PlayArrow />}
                                            component={Link}
                                            to={`/details?id=${detail.media.jellyfinItemId}`}
                                            sx={{ backgroundColor: '#2ee58d', color: '#0b1b36', fontWeight: 800, textTransform: 'none', px: 2.5 }}
                                        >
                                            Assistir na NitroPlay
                                        </Button>
                                    ) : (
                                        <Button
                                            variant='contained'
                                            startIcon={detail.media.activeRequest ? <ThumbUp /> : <AddCircleOutline />}
                                            onClick={handleRequestOrVote}
                                            sx={{ backgroundColor: '#3c99d4', color: '#0b1b36', fontWeight: 800, textTransform: 'none', px: 2.5 }}
                                        >
                                            {detail.media.activeRequest
                                                ? (detail.media.activeRequest.hasMyVote
                                                    ? `Pedido votado (${detail.media.activeRequest.voteCount})`
                                                    : `+1 Pedir também (${detail.media.activeRequest.voteCount})`)
                                                : 'Pedir na NitroPlay'}
                                        </Button>
                                    )}

                                    <Button
                                        variant='contained'
                                        startIcon={<Group />}
                                        onClick={() => setModalOpen(true)}
                                        sx={{ backgroundColor: '#ff9b26', color: '#0b1b36', fontWeight: 800, textTransform: 'none', px: 2.5 }}
                                    >
                                        Registrar / Assistimos Juntos
                                    </Button>

                                    <Button
                                        variant='outlined'
                                        startIcon={detail.inMyWatchlist ? <Bookmark /> : <BookmarkBorder />}
                                        onClick={handleToggleWatchlist}
                                        sx={{
                                            borderColor: detail.inMyWatchlist ? '#ff9b26' : 'rgba(255,255,255,0.3)',
                                            color: detail.inMyWatchlist ? '#ff9b26' : '#fff',
                                            textTransform: 'none'
                                        }}
                                    >
                                        {detail.inMyWatchlist ? 'Na minha lista Quero Ver' : 'Quero Ver'}
                                    </Button>

                                    {myLists.length > 0 && (
                                        <>
                                            <Button
                                                variant='outlined'
                                                startIcon={<PlaylistAdd />}
                                                onClick={e => setListAnchor(e.currentTarget)}
                                                sx={{ borderColor: 'rgba(255,255,255,0.3)', color: '#fff', textTransform: 'none' }}
                                            >
                                                + Lista
                                            </Button>
                                            <Menu anchorEl={listAnchor} open={Boolean(listAnchor)} onClose={() => setListAnchor(null)}>
                                                {myLists.map(ls => (
                                                    <MenuItem key={ls.id} onClick={() => handleAddToList(ls.id, ls.title)}>
                                                        {ls.title}
                                                    </MenuItem>
                                                ))}
                                            </Menu>
                                        </>
                                    )}
                                </Stack>
                            </Box>
                        </Stack>
                    </Box>

                    {/* Friends Ratings & Reviews */}
                    <Box className='np-card' sx={{ mb: 3 }}>
                        <Typography variant='h6' sx={{ fontWeight: 800, color: '#ff9b26', mb: 2 }}>
                            ⭐ O que seus amigos acharam ({detail.friendsRatings.length})
                        </Typography>
                        {detail.friendsRatings.length === 0 ? (
                            <Typography variant='body2' sx={{ color: '#9ab6d6' }}>
                                Ninguém registrou ainda. Seja o primeiro a avaliar ou marcar quem assistiu com você!
                            </Typography>
                        ) : (
                            <Stack spacing={1.6}>
                                {detail.friendsRatings.map(fr => (
                                    <Box
                                        key={fr.sessionId + fr.user.id}
                                        sx={{
                                            p: 1.6,
                                            borderRadius: 2,
                                            backgroundColor: 'rgba(255,255,255,0.04)',
                                            border: '1px solid rgba(255,255,255,0.08)'
                                        }}
                                    >
                                        <Stack direction='row' alignItems='center' justifyContent='space-between' flexWrap='wrap' gap={1}>
                                            <Stack direction='row' alignItems='center' spacing={1.2}>
                                                <Link to={`/nitroplay/profile/${fr.user.id}`} style={{ textDecoration: 'none' }}>
                                                    <Avatar
                                                        src={resolveServerAssetUrl(fr.user.avatarUrl)}
                                                        sx={{ width: 34, height: 34 }}
                                                    >
                                                        {fr.user.name.charAt(0).toUpperCase()}
                                                    </Avatar>
                                                </Link>
                                                <Box>
                                                    <Link
                                                        to={`/nitroplay/profile/${fr.user.id}`}
                                                        style={{ fontWeight: 800, color: '#fff', textDecoration: 'none', fontSize: '0.88rem' }}
                                                    >
                                                        {fr.user.name}
                                                    </Link>
                                                    <Typography variant='caption' sx={{ color: '#8faac9', display: 'block' }}>
                                                        {formatDateTimeBr(fr.watchedAtUtc)}
                                                        {fr.location ? ` · 📍 ${fr.location}` : ''}
                                                    </Typography>
                                                </Box>
                                            </Stack>
                                            <Stack direction='row' spacing={1} alignItems='center'>
                                                {fr.rating ? <StarRating value={fr.rating} readOnly size='small' /> : null}
                                                <Button
                                                    size='small'
                                                    component={Link}
                                                    to={`/nitroplay/session/${fr.sessionId}`}
                                                    sx={{ textTransform: 'none', color: '#8fd3ff', fontSize: '0.75rem' }}
                                                >
                                                    Sessão
                                                </Button>
                                            </Stack>
                                        </Stack>
                                        {fr.reviewText && (
                                            <Typography
                                                variant='body2'
                                                sx={{ color: '#dbe8f7', mt: 1, whiteSpace: 'pre-wrap' }}
                                                className={fr.hasSpoiler ? 'np-spoiler-blur' : undefined}
                                            >
                                                “{fr.reviewText}”
                                            </Typography>
                                        )}
                                    </Box>
                                ))}
                            </Stack>
                        )}
                    </Box>

                    {/* Group watch history for this title */}
                    {detail.friendsSessions.filter(s => s.isGroupSession).length > 0 && (
                        <Box className='np-card' sx={{ mb: 3 }}>
                            <Typography variant='h6' sx={{ fontWeight: 800, color: '#8fd3ff', mb: 1.5 }}>
                                👥 Sessões em grupo registradas
                            </Typography>
                            <Stack spacing={1.2}>
                                {detail.friendsSessions.filter(s => s.isGroupSession).map(s => (
                                    <Box
                                        key={s.id}
                                        onClick={() => navigate(`/nitroplay/session/${s.id}`)}
                                        sx={{
                                            p: 1.5,
                                            borderRadius: 2,
                                            cursor: 'pointer',
                                            backgroundColor: 'rgba(60,153,212,0.1)',
                                            '&:hover': { backgroundColor: 'rgba(60,153,212,0.18)' }
                                        }}
                                    >
                                        <Stack direction='row' spacing={1} alignItems='center' flexWrap='wrap'>
                                            <Typography variant='body2' sx={{ fontWeight: 700 }}>
                                                {s.participants.map(p => p.user.name).join(', ')}
                                            </Typography>
                                            <Chip size='small' label={formatDateTimeBr(s.watchedAtUtc)} sx={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', height: 22 }} />
                                            {s.location && (
                                                <Chip
                                                    size='small'
                                                    icon={<Place sx={{ fontSize: '14px !important', color: '#ff9b26 !important' }} />}
                                                    label={s.location}
                                                    sx={{ backgroundColor: 'rgba(255,155,38,0.18)', color: '#ffcf86', height: 22 }}
                                                />
                                            )}
                                        </Stack>
                                    </Box>
                                ))}
                            </Stack>
                        </Box>
                    )}

                    {/* Cast strip */}
                    {detail.cast && detail.cast.length > 0 && (
                        <Box className='np-card'>
                            <Typography variant='h6' sx={{ fontWeight: 800, mb: 1.5 }}>
                                Elenco Principal
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 1.5, overflowX: 'auto', pb: 1 }}>
                                {detail.cast.map(c => (
                                    <Box key={c.id} sx={{ width: 110, flexShrink: 0, textAlign: 'center' }}>
                                        <Avatar
                                            src={c.profileUrl}
                                            sx={{ width: 76, height: 76, mx: 'auto', mb: 0.8, border: '2px solid rgba(60,153,212,0.4)' }}
                                        >
                                            {c.name.charAt(0)}
                                        </Avatar>
                                        <Typography variant='caption' sx={{ fontWeight: 700, display: 'block', color: '#fff' }} noWrap>
                                            {c.name}
                                        </Typography>
                                        {c.character && (
                                            <Typography variant='caption' sx={{ color: '#8faac9', display: 'block', fontSize: '0.7rem' }} noWrap>
                                                {c.character}
                                            </Typography>
                                        )}
                                    </Box>
                                ))}
                            </Box>
                        </Box>
                    )}

                    <WatchSessionModal
                        open={modalOpen}
                        onClose={() => setModalOpen(false)}
                        seed={{
                            tmdbId: detail.media.tmdbId,
                            mediaType: detail.media.mediaType,
                            title: detail.media.title,
                            posterUrl: detail.media.posterUrl,
                            releaseYear: detail.media.releaseYear,
                            jellyfinItemId: detail.media.jellyfinItemId
                        }}
                        onSaved={() => {
                            setToast('Sessão salva!');
                            loadDetail();
                        }}
                    />
                </>
            )}

            <Snackbar open={Boolean(toast)} autoHideDuration={3500} onClose={() => setToast(null)} message={toast} />
        </NitroPlayShell>
    );
};

export default TitleDetailPage;
