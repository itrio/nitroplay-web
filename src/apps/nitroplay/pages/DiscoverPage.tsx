import Search from '@mui/icons-material/Search';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useApi } from 'hooks/useApi';

import { nitroPlayApi } from '../api';
import MediaPosterCard from '../components/MediaPosterCard';
import NitroPlayShell from '../components/NitroPlayShell';
import WatchSessionModal, { type WatchSessionModalSeed } from '../components/WatchSessionModal';
import type { DiscoverHome, MediaSummary } from '../types';

const DiscoverPage: React.FC = () => {
    const { user } = useApi();
    const isAdmin = Boolean(user && user.Policy && user.Policy.IsAdministrator);

    const [ home, setHome ] = useState<DiscoverHome | null>(null);
    const [ loading, setLoading ] = useState(true);

    const [ query, setQuery ] = useState('');
    const [ typeFilter, setTypeFilter ] = useState<'all' | 'movie' | 'tv'>('all');
    const [ searchResults, setSearchResults ] = useState<MediaSummary[] | null>(null);
    const [ searching, setSearching ] = useState(false);

    const [ requestTarget, setRequestTarget ] = useState<MediaSummary | null>(null);
    const [ requestNote, setRequestNote ] = useState('');
    const [ requesting, setRequesting ] = useState(false);

    const [ logSeed, setLogSeed ] = useState<WatchSessionModalSeed | null>(null);
    const [ logOpen, setLogOpen ] = useState(false);

    const [ toast, setToast ] = useState<string | null>(null);

    const loadDiscover = () => {
        setLoading(true);
        nitroPlayApi.getDiscover()
            .then(setHome)
            .catch(() => undefined)
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        loadDiscover();
    }, []);

    const handleSearch = async () => {
        const q = query.trim();
        if (!q) {
            setSearchResults(null);
            return;
        }
        setSearching(true);
        try {
            const res = await nitroPlayApi.searchCatalog(q, typeFilter);
            setSearchResults(res);
        } catch {
            setToast('Erro ao pesquisar no catálogo.');
        } finally {
            setSearching(false);
        }
    };

    const handleRequestTrigger = async (media: MediaSummary) => {
        if (media.activeRequest) {
            try {
                const updated = await nitroPlayApi.toggleRequestVote(media.activeRequest.id);
                setToast(updated.hasMyVote ? `Voto +1 registrado em "${media.title}"!` : `Voto removido de "${media.title}".`);
                if (searchResults) {
                    handleSearch();
                } else {
                    loadDiscover();
                }
            } catch {
                setToast('Não foi possível registrar o voto.');
            }
            return;
        }

        setRequestTarget(media);
        setRequestNote('');
    };

    const handleConfirmRequest = async () => {
        if (!requestTarget) return;
        setRequesting(true);
        try {
            await nitroPlayApi.createOrVoteRequest(requestTarget.tmdbId, requestTarget.mediaType, requestNote.trim() || undefined);
            setToast(`Pedido enviado: "${requestTarget.title}"! Você será avisado quando chegar na NitroPlay.`);
            setRequestTarget(null);
            if (searchResults) {
                handleSearch();
            } else {
                loadDiscover();
            }
        } catch (err) {
            setToast(err instanceof Error ? err.message : 'Erro ao enviar pedido.');
        } finally {
            setRequesting(false);
        }
    };

    const openLogModal = (media: MediaSummary) => {
        setLogSeed({
            tmdbId: media.tmdbId,
            mediaType: media.mediaType,
            title: media.title,
            posterUrl: media.posterUrl,
            releaseYear: media.releaseYear,
            jellyfinItemId: media.jellyfinItemId
        });
        setLogOpen(true);
    };

    const renderSection = (title: string, list: MediaSummary[]) => {
        if (!list || list.length === 0) return null;
        return (
            <Box sx={{ mb: 4 }}>
                <Typography variant='h6' sx={{ fontWeight: 800, mb: 1.6, color: '#fff' }}>
                    {title}
                </Typography>
                <Box className='np-poster-grid'>
                    {list.map(m => (
                        <MediaPosterCard
                            key={`${m.mediaType}_${m.tmdbId}`}
                            media={m}
                            onRequest={handleRequestTrigger}
                            onLogWatch={openLogModal}
                        />
                    ))}
                </Box>
            </Box>
        );
    };

    return (
        <NitroPlayShell>
            {/* Hero search */}
            <Box className='np-card' sx={{ mb: 3 }}>
                <Typography variant='h5' sx={{ fontWeight: 800, color: '#ff9b26', mb: 0.6 }}>
                    Descobrir & Pedir na NitroPlay
                </Typography>
                <Typography variant='body2' sx={{ color: '#a8c6e8', mb: 2 }}>
                    Pesquise qualquer filme ou série do mundo, veja o que já está disponível para assistir, peça novos títulos ou registre no seu diário!
                </Typography>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2}>
                    <TextField
                        fullWidth
                        size='small'
                        placeholder='Ex: Duna, Severance, Interstellar, O Poderoso Chefão...'
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        onKeyDown={e => {
                            if (e.key === 'Enter') handleSearch();
                        }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position='start'>
                                    <Search />
                                </InputAdornment>
                            )
                        }}
                    />
                    <Stack direction='row' spacing={0.8} alignItems='center'>
                        {([
                            { k: 'all' as const, l: 'Tudo' },
                            { k: 'movie' as const, l: 'Filmes' },
                            { k: 'tv' as const, l: 'Séries' }
                        ]).map(opt => (
                            <Chip
                                key={opt.k}
                                label={opt.l}
                                onClick={() => setTypeFilter(opt.k)}
                                variant={typeFilter === opt.k ? 'filled' : 'outlined'}
                                sx={{
                                    color: typeFilter === opt.k ? '#0b1b36' : '#d6e5f5',
                                    backgroundColor: typeFilter === opt.k ? '#3c99d4' : 'transparent',
                                    borderColor: 'rgba(60,153,212,0.4)'
                                }}
                            />
                        ))}
                        <Button
                            variant='contained'
                            onClick={handleSearch}
                            disabled={searching}
                            sx={{
                                backgroundColor: '#ff9b26',
                                color: '#0b1b36',
                                fontWeight: 800,
                                textTransform: 'none',
                                px: 2.5,
                                '&:hover': { backgroundColor: '#ffad47' }
                            }}
                        >
                            {searching ? <CircularProgress size={18} color='inherit' /> : 'Buscar'}
                        </Button>
                    </Stack>
                </Stack>
            </Box>

            {home && !home.tmdbConfigured && (
                <Alert
                    severity='warning'
                    sx={{ mb: 3 }}
                    action={
                        isAdmin ? (
                            <Button component={Link} to='/nitroplay/admin' color='inherit' size='small' sx={{ fontWeight: 700 }}>
                                Configurar TMDB Key
                            </Button>
                        ) : undefined
                    }
                >
                    A chave da API do TMDB ainda não foi configurada. Por enquanto estamos exibindo apenas os títulos da biblioteca local.
                </Alert>
            )}

            {searchResults !== null ? (
                <Box>
                    <Stack direction='row' alignItems='center' justifyContent='space-between' sx={{ mb: 2 }}>
                        <Typography variant='h6' sx={{ fontWeight: 800 }}>
                            Resultados para “{query}” ({searchResults.length})
                        </Typography>
                        <Button
                            size='small'
                            onClick={() => {
                                setQuery('');
                                setSearchResults(null);
                            }}
                            sx={{ textTransform: 'none', color: '#8fd3ff' }}
                        >
                            Voltar às tendências
                        </Button>
                    </Stack>
                    {searchResults.length === 0 ? (
                        <Box className='np-card' sx={{ textAlign: 'center', py: 5 }}>
                            <Typography variant='body1'>Nenhum resultado encontrado.</Typography>
                        </Box>
                    ) : (
                        <Box className='np-poster-grid'>
                            {searchResults.map(m => (
                                <MediaPosterCard
                                    key={`${m.mediaType}_${m.tmdbId}`}
                                    media={m}
                                    onRequest={handleRequestTrigger}
                                    onLogWatch={openLogModal}
                                />
                            ))}
                        </Box>
                    )}
                </Box>
            ) : loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress sx={{ color: '#ff9b26' }} />
                </Box>
            ) : home ? (
                <>
                    {renderSection('🔥 Em Alta na Semana', home.trending)}
                    {renderSection('🎬 Filmes Populares', home.popularMovies)}
                    {renderSection('📺 Séries Populares', home.popularSeries)}
                    {renderSection('🗓️ Próximos Lançamentos', home.upcomingMovies)}
                </>
            ) : null}

            {/* Request confirmation dialog */}
            <Dialog
                open={Boolean(requestTarget)}
                onClose={requesting ? undefined : () => setRequestTarget(null)}
                maxWidth='xs'
                fullWidth
                PaperProps={{
                    sx: {
                        background: 'linear-gradient(160deg, #0d2042, #09152b)',
                        border: '1px solid rgba(255,155,38,0.4)',
                        borderRadius: 3,
                        color: '#fff'
                    }
                }}
            >
                <DialogTitle sx={{ fontWeight: 800, color: '#ff9b26' }}>
                    Pedir na NitroPlay
                </DialogTitle>
                <DialogContent>
                    {requestTarget && (
                        <>
                            <Typography variant='subtitle1' sx={{ fontWeight: 700, mb: 1 }}>
                                {requestTarget.title} {requestTarget.releaseYear ? `(${requestTarget.releaseYear})` : ''}
                            </Typography>
                            <Typography variant='caption' sx={{ color: '#a8c6e8', display: 'block', mb: 2 }}>
                                O administrador será notificado imediatamente. Assim que o título chegar na NitroPlay, você receberá um aviso!
                            </Typography>
                            <TextField
                                fullWidth
                                multiline
                                rows={2}
                                size='small'
                                label='Observação (opcional)'
                                placeholder='Ex: Dual áudio / 4K / Temporada 1...'
                                value={requestNote}
                                onChange={e => setRequestNote(e.target.value)}
                            />
                        </>
                    )}
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setRequestTarget(null)} disabled={requesting} sx={{ color: '#a8c6e8', textTransform: 'none' }}>
                        Cancelar
                    </Button>
                    <Button
                        variant='contained'
                        onClick={handleConfirmRequest}
                        disabled={requesting}
                        sx={{ backgroundColor: '#ff9b26', color: '#0b1b36', fontWeight: 800, textTransform: 'none' }}
                    >
                        {requesting ? <CircularProgress size={18} color='inherit' /> : 'Confirmar Pedido'}
                    </Button>
                </DialogActions>
            </Dialog>

            <WatchSessionModal
                open={logOpen}
                onClose={() => setLogOpen(false)}
                seed={logSeed}
                onSaved={() => setToast('Sessão registrada no diário!')}
            />

            <Snackbar
                open={Boolean(toast)}
                autoHideDuration={4000}
                onClose={() => setToast(null)}
                message={toast}
            />
        </NitroPlayShell>
    );
};

export default DiscoverPage;
