import Favorite from '@mui/icons-material/Favorite';
import FavoriteBorder from '@mui/icons-material/FavoriteBorder';
import Group from '@mui/icons-material/Group';
import Place from '@mui/icons-material/Place';
import Replay from '@mui/icons-material/Replay';
import Search from '@mui/icons-material/Search';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { useEffect, useState } from 'react';

import { useApi } from 'hooks/useApi';

import { nitroPlayApi, resolveServerAssetUrl } from '../api';
import type { MediaSummary, UserSummary, WatchSession } from '../types';
import StarRating from './StarRating';

export interface WatchSessionModalSeed {
    tmdbId: number;
    mediaType: string;
    title: string;
    posterUrl?: string;
    releaseYear?: number;
    jellyfinItemId?: string;
    seasonNumber?: number;
    episodeNumber?: number;
    dismissPromptId?: string;
}

interface WatchSessionModalProps {
    open: boolean;
    onClose: () => void;
    seed?: WatchSessionModalSeed | null;
    onSaved?: (session: WatchSession) => void;
}

function toLocalDateTimeInput(date: Date): string {
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const WatchSessionModal: React.FC<WatchSessionModalProps> = ({
    open,
    onClose,
    seed,
    onSaved
}) => {
    const { user } = useApi();
    const [ selectedMedia, setSelectedMedia ] = useState<WatchSessionModalSeed | null>(seed || null);
    const [ searchQuery, setSearchQuery ] = useState('');
    const [ searchResults, setSearchResults ] = useState<MediaSummary[]>([]);
    const [ searching, setSearching ] = useState(false);

    const [ users, setUsers ] = useState<UserSummary[]>([]);
    const [ savedLocations, setSavedLocations ] = useState<string[]>([ 'Em casa', 'Cinema' ]);
    const [ ratingScale, setRatingScale ] = useState<string>('stars_5');

    const [ companions, setCompanions ] = useState<string[]>([]);
    const [ watchedAtLocal, setWatchedAtLocal ] = useState<string>(toLocalDateTimeInput(new Date()));
    const [ location, setLocation ] = useState<string>('Em casa');
    const [ rating, setRating ] = useState<number | undefined>(undefined);
    const [ reviewText, setReviewText ] = useState<string>('');
    const [ hasSpoiler, setHasSpoiler ] = useState<boolean>(false);
    const [ liked, setLiked ] = useState<boolean>(false);
    const [ isRewatch, setIsRewatch ] = useState<boolean>(false);

    const [ submitting, setSubmitting ] = useState(false);
    const [ error, setError ] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        setSelectedMedia(seed || null);
        setCompanions([]);
        setWatchedAtLocal(toLocalDateTimeInput(new Date()));
        setRating(undefined);
        setReviewText('');
        setHasSpoiler(false);
        setLiked(false);
        setIsRewatch(false);
        setError(null);
        setSearchQuery('');
        setSearchResults([]);

        nitroPlayApi.getUsers()
            .then(all => {
                const currentId = user && user.Id ? user.Id.replace(/-/g, '').toLowerCase() : '';
                setUsers(all.filter(u => u.id.replace(/-/g, '').toLowerCase() !== currentId));
            })
            .catch(() => undefined);

        nitroPlayApi.getMyPreferences()
            .then(prefs => {
                if (prefs.savedLocations && prefs.savedLocations.length > 0) {
                    setSavedLocations(prefs.savedLocations);
                    setLocation(prefs.savedLocations[0]);
                }
                if (prefs.ratingScale) {
                    setRatingScale(prefs.ratingScale);
                }
            })
            .catch(() => undefined);
    }, [ open, seed, user ]);

    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        setSearching(true);
        try {
            const res = await nitroPlayApi.searchCatalog(searchQuery.trim());
            setSearchResults(res.slice(0, 8));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro na busca');
        } finally {
            setSearching(false);
        }
    };

    const toggleCompanion = (id: string) => {
        setCompanions(prev => (
            prev.indexOf(id) !== -1
                ? prev.filter(x => x !== id)
                : [ ...prev, id ]
        ));
    };

    const handleSave = async () => {
        if (!selectedMedia) {
            setError('Escolha um filme ou série primeiro.');
            return;
        }
        setSubmitting(true);
        setError(null);
        try {
            const parsedDate = watchedAtLocal ? new Date(watchedAtLocal) : new Date();
            const created = await nitroPlayApi.createSession({
                tmdbId: selectedMedia.tmdbId,
                mediaType: selectedMedia.mediaType,
                seasonNumber: selectedMedia.seasonNumber,
                episodeNumber: selectedMedia.episodeNumber,
                jellyfinItemId: selectedMedia.jellyfinItemId,
                watchedAtUtc: parsedDate.toISOString(),
                location: location.trim() || undefined,
                isRewatch,
                companionUserIds: companions,
                rating,
                reviewText: reviewText.trim() || undefined,
                hasSpoiler,
                liked,
                dismissPromptId: selectedMedia.dismissPromptId,
                fallbackTitle: selectedMedia.title,
                fallbackPosterPath: selectedMedia.posterUrl,
                fallbackReleaseYear: selectedMedia.releaseYear
            });
            if (onSaved) onSaved(created);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Não foi possível salvar a sessão.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog
            open={open}
            onClose={submitting ? undefined : onClose}
            maxWidth='sm'
            fullWidth
            PaperProps={{
                sx: {
                    background: 'linear-gradient(160deg, #0d2042, #09152b)',
                    border: '1px solid rgba(60, 153, 212, 0.35)',
                    borderRadius: 3,
                    color: '#f3f6fb'
                }
            }}
        >
            <DialogTitle sx={{ fontWeight: 800, color: '#ff9b26', pb: 1 }}>
                🎬 Registrar no Diário / Assistimos Juntos
            </DialogTitle>
            <DialogContent dividers sx={{ borderColor: 'rgba(255,255,255,0.1)' }}>
                {error && <Alert severity='error' sx={{ mb: 2 }}>{error}</Alert>}

                {!selectedMedia ? (
                    <Box sx={{ mb: 2 }}>
                        <Typography variant='subtitle2' sx={{ mb: 1, color: '#a8c6e8' }}>
                            Qual filme ou série você assistiu?
                        </Typography>
                        <Stack direction='row' spacing={1}>
                            <TextField
                                fullWidth
                                size='small'
                                placeholder='Buscar no catálogo global TMDB...'
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter') handleSearch();
                                }}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position='start'>
                                            <Search fontSize='small' />
                                        </InputAdornment>
                                    )
                                }}
                            />
                            <Button
                                variant='contained'
                                onClick={handleSearch}
                                disabled={searching}
                                sx={{ backgroundColor: '#3c99d4', textTransform: 'none', fontWeight: 700 }}
                            >
                                {searching ? <CircularProgress size={18} color='inherit' /> : 'Buscar'}
                            </Button>
                        </Stack>
                        {searchResults.length > 0 && (
                            <Stack spacing={1} sx={{ mt: 1.5, maxHeight: 240, overflowY: 'auto' }}>
                                {searchResults.map(item => (
                                    <Box
                                        key={`${item.mediaType}_${item.tmdbId}`}
                                        onClick={() => setSelectedMedia({
                                            tmdbId: item.tmdbId,
                                            mediaType: item.mediaType,
                                            title: item.title,
                                            posterUrl: item.posterUrl,
                                            releaseYear: item.releaseYear,
                                            jellyfinItemId: item.jellyfinItemId
                                        })}
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1.5,
                                            p: 1,
                                            borderRadius: 2,
                                            cursor: 'pointer',
                                            backgroundColor: 'rgba(255,255,255,0.05)',
                                            '&:hover': { backgroundColor: 'rgba(255,155,38,0.16)' }
                                        }}
                                    >
                                        {item.posterUrl && (
                                            <Box
                                                component='img'
                                                src={resolveServerAssetUrl(item.posterUrl)}
                                                alt={item.title}
                                                sx={{ width: 38, height: 56, borderRadius: 1, objectFit: 'cover' }}
                                            />
                                        )}
                                        <Box>
                                            <Typography variant='body2' sx={{ fontWeight: 700 }}>{item.title}</Typography>
                                            <Typography variant='caption' sx={{ color: '#9bb6d6' }}>
                                                {item.mediaType === 'tv' ? 'Série' : 'Filme'}
                                                {item.releaseYear ? ` · ${item.releaseYear}` : ''}
                                            </Typography>
                                        </Box>
                                    </Box>
                                ))}
                            </Stack>
                        )}
                    </Box>
                ) : (
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 2,
                            p: 1.5,
                            mb: 2.5,
                            borderRadius: 2,
                            backgroundColor: 'rgba(60,153,212,0.12)',
                            border: '1px solid rgba(60,153,212,0.28)'
                        }}
                    >
                        {selectedMedia.posterUrl && (
                            <Box
                                component='img'
                                src={resolveServerAssetUrl(selectedMedia.posterUrl)}
                                alt={selectedMedia.title}
                                sx={{ width: 52, height: 78, borderRadius: 1.5, objectFit: 'cover' }}
                            />
                        )}
                        <Box sx={{ flexGrow: 1 }}>
                            <Typography variant='subtitle1' sx={{ fontWeight: 800 }}>
                                {selectedMedia.title}
                            </Typography>
                            <Typography variant='caption' sx={{ color: '#a8c6e8' }}>
                                {selectedMedia.mediaType === 'tv' ? 'Série' : 'Filme'}
                                {selectedMedia.releaseYear ? ` (${selectedMedia.releaseYear})` : ''}
                                {selectedMedia.seasonNumber ? ` · T${selectedMedia.seasonNumber}E${selectedMedia.episodeNumber || 1}` : ''}
                            </Typography>
                        </Box>
                        {!seed && (
                            <Button size='small' onClick={() => setSelectedMedia(null)} sx={{ textTransform: 'none' }}>
                                Trocar
                            </Button>
                        )}
                    </Box>
                )}

                {/* Friends watched with */}
                <Box sx={{ mb: 2.5 }}>
                    <Typography variant='subtitle2' sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.7, color: '#ffba52', fontWeight: 700 }}>
                        <Group fontSize='small' /> Quem assistiu com você?
                    </Typography>
                    {users.length === 0 ? (
                        <Typography variant='caption' sx={{ color: '#8faac9' }}>
                            Nenhum outro usuário encontrado na NitroPlay.
                        </Typography>
                    ) : (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                            {users.map(friend => {
                                const selected = companions.indexOf(friend.id) !== -1;
                                return (
                                    <Chip
                                        key={friend.id}
                                        avatar={
                                            <Avatar src={resolveServerAssetUrl(friend.avatarUrl)}>
                                                {friend.name.charAt(0).toUpperCase()}
                                            </Avatar>
                                        }
                                        label={selected ? `✓ ${friend.name}` : friend.name}
                                        onClick={() => toggleCompanion(friend.id)}
                                        variant={selected ? 'filled' : 'outlined'}
                                        sx={{
                                            fontWeight: selected ? 700 : 500,
                                            color: selected ? '#0b1b36' : '#e0ecfa',
                                            backgroundColor: selected ? '#ff9b26' : 'rgba(255,255,255,0.05)',
                                            borderColor: selected ? '#ff9b26' : 'rgba(255,255,255,0.22)',
                                            '&:hover': {
                                                backgroundColor: selected ? '#ffa940' : 'rgba(60,153,212,0.2)'
                                            }
                                        }}
                                    />
                                );
                            })}
                        </Box>
                    )}
                    {companions.length > 0 && (
                        <Typography variant='caption' sx={{ display: 'block', mt: 0.8, color: '#8fd3ff' }}>
                            ✨ Entra automaticamente no diário e na lista de assistidos deles, com convite para avaliarem!
                        </Typography>
                    )}
                </Box>

                {/* Date & Location */}
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
                    <TextField
                        label='Data e Hora'
                        type='datetime-local'
                        size='small'
                        fullWidth
                        value={watchedAtLocal}
                        onChange={e => setWatchedAtLocal(e.target.value)}
                        InputLabelProps={{ shrink: true }}
                    />
                    <TextField
                        label='Onde assistiram?'
                        size='small'
                        fullWidth
                        placeholder='Ex: Em casa, Cinema, Casa do Pedro...'
                        value={location}
                        onChange={e => setLocation(e.target.value)}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position='start'>
                                    <Place fontSize='small' sx={{ color: '#ff9b26' }} />
                                </InputAdornment>
                            )
                        }}
                    />
                </Stack>

                {/* Quick location chips */}
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8, mb: 2.5 }}>
                    {savedLocations.map(loc => (
                        <Chip
                            key={loc}
                            label={loc}
                            size='small'
                            onClick={() => setLocation(loc)}
                            variant={location === loc ? 'filled' : 'outlined'}
                            sx={{
                                fontSize: '0.75rem',
                                color: location === loc ? '#0b1b36' : '#c6daef',
                                backgroundColor: location === loc ? '#3c99d4' : 'transparent',
                                borderColor: 'rgba(60,153,212,0.4)'
                            }}
                        />
                    ))}
                </Box>

                {/* Rating & flags */}
                <Box sx={{ mb: 2 }}>
                    <Typography variant='subtitle2' sx={{ mb: 0.8, color: '#a8c6e8' }}>
                        Sua nota
                    </Typography>
                    <Stack direction='row' alignItems='center' spacing={2} flexWrap='wrap'>
                        <StarRating value={rating} onChange={setRating} size='large' scale={ratingScale} />
                        <Chip
                            icon={liked ? <Favorite sx={{ color: '#ff5277 !important' }} /> : <FavoriteBorder />}
                            label={liked ? 'Amei!' : 'Curtir'}
                            onClick={() => setLiked(v => !v)}
                            variant={liked ? 'filled' : 'outlined'}
                            sx={{
                                backgroundColor: liked ? 'rgba(255,82,119,0.22)' : 'transparent',
                                borderColor: liked ? '#ff5277' : 'rgba(255,255,255,0.2)',
                                color: '#fff'
                            }}
                        />
                        <Chip
                            icon={<Replay />}
                            label='Reassistido'
                            onClick={() => setIsRewatch(v => !v)}
                            variant={isRewatch ? 'filled' : 'outlined'}
                            sx={{
                                backgroundColor: isRewatch ? 'rgba(60,153,212,0.28)' : 'transparent',
                                borderColor: isRewatch ? '#3c99d4' : 'rgba(255,255,255,0.2)',
                                color: '#fff'
                            }}
                        />
                    </Stack>
                </Box>

                {/* Review */}
                <TextField
                    label='Seu comentário / review (opcional)'
                    multiline
                    rows={3}
                    fullWidth
                    placeholder='O que você achou? Valeu a pipoca?'
                    value={reviewText}
                    onChange={e => setReviewText(e.target.value)}
                    sx={{ mb: 1 }}
                />

                <FormControlLabel
                    control={
                        <Switch
                            checked={hasSpoiler}
                            onChange={e => setHasSpoiler(e.target.checked)}
                            color='warning'
                        />
                    }
                    label={<Typography variant='caption'>Contém spoiler (ocultar texto até clicarem)</Typography>}
                />
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2 }}>
                <Button onClick={onClose} disabled={submitting} sx={{ color: '#a8c6e8', textTransform: 'none' }}>
                    Cancelar
                </Button>
                <Button
                    variant='contained'
                    onClick={handleSave}
                    disabled={submitting || !selectedMedia}
                    sx={{
                        backgroundColor: '#ff9b26',
                        color: '#0b1b36',
                        fontWeight: 800,
                        textTransform: 'none',
                        px: 3,
                        '&:hover': { backgroundColor: '#ffad47' }
                    }}
                >
                    {submitting ? <CircularProgress size={20} color='inherit' /> : (companions.length > 0 ? `Registrar para ${companions.length + 1} pessoas` : 'Salvar no Diário')}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default WatchSessionModal;
