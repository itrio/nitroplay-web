import Bookmark from '@mui/icons-material/Bookmark';
import BookmarkBorder from '@mui/icons-material/BookmarkBorder';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Close from '@mui/icons-material/Close';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import Group from '@mui/icons-material/Group';
import OpenInNew from '@mui/icons-material/OpenInNew';
import Star from '@mui/icons-material/Star';
import Avatar from '@mui/material/Avatar';
import AvatarGroup from '@mui/material/AvatarGroup';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { useApi } from 'hooks/useApi';

import { nitroPlayApi, resolveServerAssetUrl } from '../api';
import type { CatalogDetail, PendingWatchPrompt } from '../types';
import StarRating from './StarRating';
import WatchRoomManager, { openWatchRoomDialog } from './WatchRoomManager';
import WatchSessionModal, { type WatchSessionModalSeed } from './WatchSessionModal';

import '../nitroplay.scss';

export const GlobalSocialWidgets: React.FC = () => {
    const { user } = useApi();
    const location = useLocation();
    const [ searchParams ] = useSearchParams();
    const navigate = useNavigate();

    const [ pendingPrompt, setPendingPrompt ] = useState<PendingWatchPrompt | null>(null);
    const [ quickRating, setQuickRating ] = useState<number | undefined>(undefined);
    const [ modalSeed, setModalSeed ] = useState<WatchSessionModalSeed | null>(null);
    const [ modalOpen, setModalOpen ] = useState(false);

    const [ itemSocial, setItemSocial ] = useState<CatalogDetail | null>(null);
    const [ dockExpanded, setDockExpanded ] = useState(true);
    const [ dockHidden, setDockHidden ] = useState(false);
    const [ toast, setToast ] = useState<string | null>(null);

    const isVideoPage = location.pathname === '/video';
    const isDetailsPage = location.pathname === '/details';
    const detailsItemId = isDetailsPage ? searchParams.get('id') : null;

    // Check lightweight post-playback star-rating prompts (the watch itself was ALREADY auto-recorded!)
    useEffect(() => {
        if (!user || isVideoPage) return;
        let cancelled = false;
        nitroPlayApi.getPendingPrompts()
            .then(prompts => {
                if (!cancelled && prompts && prompts.length > 0) {
                    setPendingPrompt(prompts[0]);
                    setQuickRating(undefined);
                }
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [ user, isVideoPage, location.pathname ]);

    // Load NitroPlay Social enrichment whenever user opens a movie/series details page
    useEffect(() => {
        setItemSocial(null);
        setDockHidden(false);
        if (!user || !detailsItemId) return;
        let cancelled = false;
        nitroPlayApi.getLibraryItemSocial(detailsItemId)
            .then(detail => {
                if (!cancelled && detail) {
                    setItemSocial(detail);
                }
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [ user, detailsItemId ]);

    if (!user || isVideoPage) return null;

    const handleDismissPrompt = async () => {
        if (!pendingPrompt) return;
        const id = pendingPrompt.id;
        setPendingPrompt(null);
        nitroPlayApi.dismissPrompt(id).catch(() => undefined);
    };

    // 1-click inline star rating directly on the auto-recorded session!
    const handleQuickStarRate = async (stars: number | undefined) => {
        if (!pendingPrompt || !stars) return;
        setQuickRating(stars);
        try {
            if (pendingPrompt.sessionId) {
                await nitroPlayApi.rateSession(pendingPrompt.sessionId, {
                    rating: stars,
                    hasSpoiler: false,
                    liked: stars >= 4.5
                });
            } else {
                await nitroPlayApi.createSession({
                    tmdbId: pendingPrompt.tmdbId,
                    mediaType: pendingPrompt.mediaType,
                    seasonNumber: pendingPrompt.seasonNumber,
                    episodeNumber: pendingPrompt.episodeNumber,
                    jellyfinItemId: pendingPrompt.jellyfinItemId,
                    location: pendingPrompt.location,
                    companionUserIds: [],
                    rating: stars,
                    hasSpoiler: false,
                    liked: stars >= 4.5,
                    dismissPromptId: pendingPrompt.id,
                    fallbackTitle: pendingPrompt.title,
                    fallbackPosterPath: pendingPrompt.posterUrl
                });
            }
            setToast(`Nota ${stars}★ salva para "${pendingPrompt.title}"!`);
            setPendingPrompt(null);
        } catch {
            setToast('Não foi possível salvar a nota.');
        }
    };

    const handleToggleWatchlist = async () => {
        if (!itemSocial) return;
        try {
            const res = await nitroPlayApi.toggleWatchlist(itemSocial.media.mediaType, itemSocial.media.tmdbId);
            setItemSocial(prev => (prev ? { ...prev, inMyWatchlist: res.inWatchlist } : prev));
        } catch {
            // ignore
        }
    };

    return (
        <>
            {/* Collective Watch Room prompt on session start + toolbar trigger */}
            <WatchRoomManager />

            {/* Lightweight 1-click star rating card after automatic watch recording */}
            {pendingPrompt && !modalOpen && (
                <Box
                    className='np-details-social-dock'
                    sx={{ bottom: itemSocial && !dockHidden ? 245 : 20, borderColor: '#2ee58d' }}
                >
                    <Box sx={{ p: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                            {pendingPrompt.posterUrl && (
                                <Box
                                    component='img'
                                    src={resolveServerAssetUrl(pendingPrompt.posterUrl)}
                                    alt={pendingPrompt.title}
                                    sx={{ width: 48, height: 72, borderRadius: 1.5, objectFit: 'cover', flexShrink: 0 }}
                                />
                            )}
                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                <Typography variant='caption' sx={{ color: '#2ee58d', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 0.4 }}>
                                    <CheckCircle sx={{ fontSize: 14 }} /> SALVO AUTOMATICAMENTE NO DIÁRIO
                                </Typography>
                                <Typography variant='subtitle2' sx={{ fontWeight: 800, color: '#fff', mt: 0.2 }}>
                                    {pendingPrompt.title}
                                </Typography>
                                <Typography variant='caption' sx={{ color: '#9ab6d6', display: 'block', mt: 0.2 }}>
                                    {pendingPrompt.location ? `📍 ${pendingPrompt.location}` : ''}
                                    {pendingPrompt.companionsSummary ? ` · 👥 Com ${pendingPrompt.companionsSummary}` : ''}
                                </Typography>
                            </Box>
                            <IconButton size='small' onClick={handleDismissPrompt} sx={{ color: '#8faac9' }}>
                                <Close fontSize='small' />
                            </IconButton>
                        </Box>

                        <Box sx={{ mt: 1.5, p: 1.2, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.05)', textAlign: 'center' }}>
                            <Typography variant='caption' sx={{ color: '#ffba52', display: 'block', mb: 0.6, fontWeight: 700 }}>
                                Que nota você dá? (1 clique)
                            </Typography>
                            <StarRating value={quickRating} onChange={handleQuickStarRate} size='large' />
                        </Box>

                        <Stack direction='row' spacing={1} justifyContent='space-between' sx={{ mt: 1 }}>
                            {pendingPrompt.sessionId && (
                                <Button
                                    size='small'
                                    onClick={() => {
                                        const sid = pendingPrompt.sessionId;
                                        handleDismissPrompt();
                                        navigate(`/nitroplay/session/${sid}`);
                                    }}
                                    sx={{ color: '#8fd3ff', textTransform: 'none', fontSize: '0.78rem' }}
                                >
                                    Escrever comentário
                                </Button>
                            )}
                            <Button
                                size='small'
                                onClick={handleDismissPrompt}
                                sx={{ color: '#9ab6d6', textTransform: 'none', ml: 'auto', fontSize: '0.78rem' }}
                            >
                                Pular
                            </Button>
                        </Stack>
                    </Box>
                </Box>
            )}

            {/* Floating NitroPlay Social panel on standard Jellyfin movie/series details pages */}
            {itemSocial && !dockHidden && (
                <Box className='np-details-social-dock'>
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            px: 2,
                            py: 1.2,
                            backgroundColor: 'rgba(255, 155, 38, 0.14)',
                            cursor: 'pointer'
                        }}
                        onClick={() => setDockExpanded(v => !v)}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Star sx={{ color: '#ff9b26', fontSize: 20 }} />
                            <Typography variant='subtitle2' sx={{ fontWeight: 800, color: '#fff' }}>
                                NitroPlay Social
                            </Typography>
                            {itemSocial.media.friendsAverageRating ? (
                                <Typography variant='caption' sx={{ color: '#ffba52', fontWeight: 800 }}>
                                    {itemSocial.media.friendsAverageRating.toFixed(1)} ★ ({itemSocial.media.friendsWatchedCount})
                                </Typography>
                            ) : (
                                <Typography variant='caption' sx={{ color: '#9ab6d6' }}>
                                    Ninguém avaliou ainda
                                </Typography>
                            )}
                        </Box>
                        <Box>
                            <IconButton size='small' sx={{ color: '#d6e5f5' }}>
                                {dockExpanded ? <ExpandMore fontSize='small' /> : <ExpandLess fontSize='small' />}
                            </IconButton>
                            <IconButton
                                size='small'
                                sx={{ color: '#8faac9' }}
                                onClick={e => {
                                    e.stopPropagation();
                                    setDockHidden(true);
                                }}
                            >
                                <Close fontSize='small' />
                            </IconButton>
                        </Box>
                    </Box>

                    {dockExpanded && (
                        <Box sx={{ p: 1.8 }}>
                            {itemSocial.friendsRatings.length > 0 && (
                                <Box sx={{ mb: 1.5 }}>
                                    <Stack direction='row' alignItems='center' justifyContent='space-between' sx={{ mb: 1 }}>
                                        <AvatarGroup max={5} sx={{ '& .MuiAvatar-root': { width: 26, height: 26, fontSize: 12 } }}>
                                            {itemSocial.friendsRatings.map(fr => (
                                                <Avatar
                                                    key={fr.user.id}
                                                    src={resolveServerAssetUrl(fr.user.avatarUrl)}
                                                    title={`${fr.user.name}${fr.rating ? ` — ${fr.rating}★` : ''}`}
                                                >
                                                    {fr.user.name.charAt(0).toUpperCase()}
                                                </Avatar>
                                            ))}
                                        </AvatarGroup>
                                        <Typography variant='caption' sx={{ color: '#9ab6d6' }}>
                                            {itemSocial.friendsRatings.length} amigo(s) assistiram
                                        </Typography>
                                    </Stack>
                                    <Stack spacing={0.8} sx={{ maxHeight: 130, overflowY: 'auto' }}>
                                        {itemSocial.friendsRatings.slice(0, 3).map(fr => (
                                            <Box
                                                key={fr.sessionId + fr.user.id}
                                                sx={{
                                                    p: 1,
                                                    borderRadius: 1.5,
                                                    backgroundColor: 'rgba(255,255,255,0.05)'
                                                }}
                                            >
                                                <Stack direction='row' alignItems='center' justifyContent='space-between'>
                                                    <Typography variant='caption' sx={{ fontWeight: 700, color: '#fff' }}>
                                                        {fr.user.name}
                                                    </Typography>
                                                    {fr.rating ? <StarRating value={fr.rating} readOnly size='small' /> : null}
                                                </Stack>
                                                {fr.reviewText && (
                                                    <Typography
                                                        variant='caption'
                                                        sx={{ color: '#c6daef', display: 'block', mt: 0.3 }}
                                                        className={fr.hasSpoiler ? 'np-spoiler-blur' : undefined}
                                                    >
                                                        {fr.reviewText}
                                                    </Typography>
                                                )}
                                            </Box>
                                        ))}
                                    </Stack>
                                </Box>
                            )}

                            <Stack direction='row' spacing={1}>
                                <Button
                                    fullWidth
                                    size='small'
                                    variant='contained'
                                    startIcon={<Group fontSize='small' />}
                                    onClick={openWatchRoomDialog}
                                    sx={{
                                        backgroundColor: '#ff9b26',
                                        color: '#0b1b36',
                                        fontWeight: 800,
                                        textTransform: 'none',
                                        '&:hover': { backgroundColor: '#ffad47' }
                                    }}
                                >
                                    Sessão Coletiva
                                </Button>
                                <Button
                                    size='small'
                                    variant='outlined'
                                    onClick={() => {
                                        setModalSeed({
                                            tmdbId: itemSocial.media.tmdbId,
                                            mediaType: itemSocial.media.mediaType,
                                            title: itemSocial.media.title,
                                            posterUrl: itemSocial.media.posterUrl,
                                            releaseYear: itemSocial.media.releaseYear,
                                            jellyfinItemId: itemSocial.media.jellyfinItemId || detailsItemId || undefined
                                        });
                                        setModalOpen(true);
                                    }}
                                    sx={{ borderColor: '#ff9b26', color: '#ffba52', textTransform: 'none', minWidth: 'auto', px: 1.4 }}
                                >
                                    Avaliar
                                </Button>
                                <IconButton
                                    size='small'
                                    onClick={handleToggleWatchlist}
                                    title={itemSocial.inMyWatchlist ? 'Remover de Quero Ver' : 'Adicionar a Quero Ver'}
                                    sx={{
                                        color: itemSocial.inMyWatchlist ? '#ff9b26' : '#c6daef',
                                        border: '1px solid rgba(255,255,255,0.2)',
                                        borderRadius: 1.5
                                    }}
                                >
                                    {itemSocial.inMyWatchlist ? <Bookmark fontSize='small' /> : <BookmarkBorder fontSize='small' />}
                                </IconButton>
                                <IconButton
                                    size='small'
                                    onClick={() => navigate(`/nitroplay/title/${itemSocial.media.mediaType}/${itemSocial.media.tmdbId}`)}
                                    title='Abrir página social completa'
                                    sx={{
                                        color: '#8fd3ff',
                                        border: '1px solid rgba(60,153,212,0.4)',
                                        borderRadius: 1.5
                                    }}
                                >
                                    <OpenInNew fontSize='small' />
                                </IconButton>
                            </Stack>
                        </Box>
                    )}
                </Box>
            )}

            <WatchSessionModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                seed={modalSeed}
                onSaved={() => {
                    if (detailsItemId) {
                        nitroPlayApi.getLibraryItemSocial(detailsItemId)
                            .then(setItemSocial)
                            .catch(() => undefined);
                    }
                }}
            />

            <Snackbar open={Boolean(toast)} autoHideDuration={3500} onClose={() => setToast(null)} message={toast} />
        </>
    );
};

export default GlobalSocialWidgets;
