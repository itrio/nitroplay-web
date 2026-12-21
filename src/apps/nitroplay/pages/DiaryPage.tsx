import Add from '@mui/icons-material/Add';
import Delete from '@mui/icons-material/Delete';
import Group from '@mui/icons-material/Group';
import Place from '@mui/icons-material/Place';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useApi } from 'hooks/useApi';

import { formatDateTimeBr, nitroPlayApi, resolveServerAssetUrl } from '../api';
import MediaPosterCard from '../components/MediaPosterCard';
import NitroPlayShell from '../components/NitroPlayShell';
import StarRating from '../components/StarRating';
import WatchSessionModal from '../components/WatchSessionModal';
import type { CustomList, MediaSummary, WatchSession } from '../types';

const DiaryPage: React.FC = () => {
    const { user } = useApi();
    const navigate = useNavigate();
    const currentUserNorm = user && user.Id ? user.Id.replace(/-/g, '').toLowerCase() : '';

    const [ tab, setTab ] = useState<number>(0);
    const [ diary, setDiary ] = useState<WatchSession[]>([]);
    const [ watchlist, setWatchlist ] = useState<MediaSummary[]>([]);
    const [ lists, setLists ] = useState<CustomList[]>([]);
    const [ loading, setLoading ] = useState<boolean>(true);
    const [ modalOpen, setModalOpen ] = useState<boolean>(false);

    const [ newListOpen, setNewListOpen ] = useState<boolean>(false);
    const [ newListTitle, setNewListTitle ] = useState<string>('');
    const [ newListDesc, setNewListDesc ] = useState<string>('');
    const [ toast, setToast ] = useState<string | null>(null);

    const loadAll = useCallback(async () => {
        setLoading(true);
        try {
            const [ d, wl, ls ] = await Promise.all([
                nitroPlayApi.getDiary(undefined, 0, 80),
                nitroPlayApi.getWatchlist(),
                nitroPlayApi.getLists()
            ]);
            setDiary(d || []);
            setWatchlist(wl || []);
            setLists(ls || []);
        } catch {
            // ignore
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAll();
    }, [ loadAll ]);

    const handleDeleteSession = async (id: string) => {
        if (!window.confirm('Excluir este registro do diário?')) return;
        try {
            await nitroPlayApi.deleteSession(id);
            setDiary(prev => prev.filter(s => s.id !== id));
            setToast('Registro removido.');
        } catch {
            setToast('Não foi possível remover.');
        }
    };

    const handleCreateList = async () => {
        if (!newListTitle.trim()) return;
        try {
            const created = await nitroPlayApi.createList(newListTitle.trim(), newListDesc.trim() || undefined, true);
            setLists(prev => [ created, ...prev ]);
            setNewListTitle('');
            setNewListDesc('');
            setNewListOpen(false);
            setToast(`Lista "${created.title}" criada!`);
        } catch {
            setToast('Erro ao criar lista.');
        }
    };

    const handleDeleteList = async (id: string) => {
        if (!window.confirm('Excluir esta lista?')) return;
        try {
            await nitroPlayApi.deleteList(id);
            setLists(prev => prev.filter(l => l.id !== id));
        } catch {
            // ignore
        }
    };

    // Group diary by Month/Year
    const grouped: { monthLabel: string; sessions: WatchSession[] }[] = [];
    for (let i = 0; i < diary.length; i++) {
        const s = diary[i];
        const dt = new Date(s.watchedAtUtc);
        const label = dt.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
        const last = grouped.length > 0 ? grouped[grouped.length - 1] : null;
        if (last && last.monthLabel === label) {
            last.sessions.push(s);
        } else {
            grouped.push({ monthLabel: label, sessions: [ s ] });
        }
    }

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
                        borderRadius: '10px'
                    }}
                >
                    Registrar assistido
                </Button>
            }
        >
            <Tabs
                value={tab}
                onChange={(_e, v: number) => setTab(v)}
                sx={{
                    mb: 2.5,
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                    '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, color: '#9ab6d6' },
                    '& .Mui-selected': { color: '#ff9b26 !important' },
                    '& .MuiTabs-indicator': { backgroundColor: '#ff9b26' }
                }}
            >
                <Tab label={`Meu Diário (${diary.length})`} />
                <Tab label={`Quero Ver (${watchlist.length})`} />
                <Tab label={`Minhas Listas (${lists.length})`} />
            </Tabs>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress sx={{ color: '#ff9b26' }} />
                </Box>
            ) : tab === 0 ? (
                grouped.length === 0 ? (
                    <Box className='np-card' sx={{ textAlign: 'center', py: 6 }}>
                        <Typography variant='h6' sx={{ fontWeight: 700, mb: 1 }}>
                            Seu diário cinematográfico está vazio 🎬
                        </Typography>
                        <Typography variant='body2' sx={{ color: '#9ab6d6', mb: 2 }}>
                            Registre os filmes e séries que você assistiu (ou importe seu histórico do Trakt em Preferências!).
                        </Typography>
                        <Stack direction='row' spacing={1.5} justifyContent='center'>
                            <Button
                                variant='contained'
                                onClick={() => setModalOpen(true)}
                                sx={{ backgroundColor: '#ff9b26', color: '#0b1b36', fontWeight: 800, textTransform: 'none' }}
                            >
                                Registrar agora
                            </Button>
                            <Button
                                component={Link}
                                to='/nitroplay/settings'
                                variant='outlined'
                                sx={{ borderColor: '#3c99d4', color: '#8fd3ff', textTransform: 'none' }}
                            >
                                Importar do Trakt
                            </Button>
                        </Stack>
                    </Box>
                ) : (
                    <Stack spacing={3}>
                        {grouped.map(g => (
                            <Box key={g.monthLabel}>
                                <Typography
                                    variant='subtitle1'
                                    sx={{
                                        fontWeight: 800,
                                        color: '#ffba52',
                                        textTransform: 'capitalize',
                                        mb: 1.4
                                    }}
                                >
                                    {g.monthLabel}
                                </Typography>
                                <Stack spacing={1.5}>
                                    {g.sessions.map(s => {
                                        const me = s.participants.find(p => p.user.id.replace(/-/g, '').toLowerCase() === currentUserNorm);
                                        const others = s.participants.filter(p => p.user.id.replace(/-/g, '').toLowerCase() !== currentUserNorm);
                                        const canDelete = s.creator.id.replace(/-/g, '').toLowerCase() === currentUserNorm;

                                        return (
                                            <Box key={s.id} className='np-card' sx={{ py: 1.5 }}>
                                                <Stack direction='row' spacing={2} alignItems='center'>
                                                    {s.media.posterUrl && (
                                                        <Box
                                                            component='img'
                                                            src={resolveServerAssetUrl(s.media.posterUrl)}
                                                            alt={s.media.title}
                                                            onClick={() => navigate(`/nitroplay/title/${s.media.mediaType}/${s.media.tmdbId}`)}
                                                            sx={{ width: 58, height: 86, borderRadius: 1.5, objectFit: 'cover', cursor: 'pointer', flexShrink: 0 }}
                                                        />
                                                    )}
                                                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                                        <Stack direction='row' alignItems='center' spacing={1} flexWrap='wrap'>
                                                            <Typography
                                                                variant='subtitle1'
                                                                onClick={() => navigate(`/nitroplay/title/${s.media.mediaType}/${s.media.tmdbId}`)}
                                                                sx={{ fontWeight: 800, cursor: 'pointer', '&:hover': { color: '#ff9b26' } }}
                                                            >
                                                                {s.media.title}
                                                            </Typography>
                                                            {s.media.releaseYear && (
                                                                <Typography variant='caption' sx={{ color: '#8faac9' }}>
                                                                    ({s.media.releaseYear})
                                                                </Typography>
                                                            )}
                                                        </Stack>

                                                        <Stack direction='row' spacing={0.8} flexWrap='wrap' sx={{ mt: 0.5 }}>
                                                            <Chip
                                                                size='small'
                                                                label={formatDateTimeBr(s.watchedAtUtc)}
                                                                sx={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#d8e6f8', fontSize: '0.72rem', height: 22 }}
                                                            />
                                                            {s.location && (
                                                                <Chip
                                                                    size='small'
                                                                    icon={<Place sx={{ fontSize: '14px !important', color: '#ff9b26 !important' }} />}
                                                                    label={s.location}
                                                                    sx={{ backgroundColor: 'rgba(255,155,38,0.14)', color: '#ffcf86', fontSize: '0.72rem', height: 22 }}
                                                                />
                                                            )}
                                                            {others.length > 0 && (
                                                                <Chip
                                                                    size='small'
                                                                    icon={<Group sx={{ fontSize: '14px !important', color: '#8fd3ff !important' }} />}
                                                                    label={`Com ${others.map(o => o.user.name).join(', ')}`}
                                                                    onClick={() => navigate(`/nitroplay/session/${s.id}`)}
                                                                    sx={{ backgroundColor: 'rgba(60,153,212,0.2)', color: '#8fd3ff', fontSize: '0.72rem', height: 22 }}
                                                                />
                                                            )}
                                                        </Stack>

                                                        {me && me.rating ? (
                                                            <Box sx={{ mt: 0.7 }}>
                                                                <StarRating value={me.rating} readOnly size='small' />
                                                            </Box>
                                                        ) : me && me.status === 'pending_rating' ? (
                                                            <Button
                                                                size='small'
                                                                component={Link}
                                                                to={`/nitroplay/session/${s.id}`}
                                                                sx={{ mt: 0.5, px: 1, py: 0.2, color: '#ff9b26', fontWeight: 700, textTransform: 'none' }}
                                                            >
                                                                ⭐ Dar minha nota
                                                            </Button>
                                                        ) : null}

                                                        {me && me.reviewText && (
                                                            <Typography variant='caption' sx={{ color: '#c6daef', display: 'block', mt: 0.4 }}>
                                                                “{me.reviewText}”
                                                            </Typography>
                                                        )}
                                                    </Box>

                                                    <Stack direction='row' spacing={0.5} alignItems='center'>
                                                        <Button
                                                            size='small'
                                                            component={Link}
                                                            to={`/nitroplay/session/${s.id}`}
                                                            sx={{ textTransform: 'none', color: '#8fd3ff' }}
                                                        >
                                                            Detalhes
                                                        </Button>
                                                        {canDelete && (
                                                            <IconButton size='small' onClick={() => handleDeleteSession(s.id)} sx={{ color: '#8faac9' }}>
                                                                <Delete fontSize='small' />
                                                            </IconButton>
                                                        )}
                                                    </Stack>
                                                </Stack>
                                            </Box>
                                        );
                                    })}
                                </Stack>
                            </Box>
                        ))}
                    </Stack>
                )
            ) : tab === 1 ? (
                watchlist.length === 0 ? (
                    <Box className='np-card' sx={{ textAlign: 'center', py: 6 }}>
                        <Typography variant='h6' sx={{ fontWeight: 700, mb: 1 }}>
                            Sua lista Quero Ver está vazia 📌
                        </Typography>
                        <Typography variant='body2' sx={{ color: '#9ab6d6' }}>
                            Salve filmes e séries que quer ver depois clicando no ícone de marcador na página de qualquer título.
                        </Typography>
                    </Box>
                ) : (
                    <Box className='np-poster-grid'>
                        {watchlist.map(m => (
                            <MediaPosterCard key={`${m.mediaType}_${m.tmdbId}`} media={m} />
                        ))}
                    </Box>
                )
            ) : (
                <Box>
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
                        <Button
                            variant='contained'
                            size='small'
                            startIcon={<Add />}
                            onClick={() => setNewListOpen(true)}
                            sx={{ backgroundColor: '#3c99d4', color: '#0b1b36', fontWeight: 800, textTransform: 'none' }}
                        >
                            Nova lista
                        </Button>
                    </Box>
                    {lists.length === 0 ? (
                        <Box className='np-card' sx={{ textAlign: 'center', py: 6 }}>
                            <Typography variant='h6' sx={{ fontWeight: 700, mb: 1 }}>
                                Nenhuma lista personalizada ainda
                            </Typography>
                            <Typography variant='body2' sx={{ color: '#9ab6d6' }}>
                                Crie listas temáticas como “Top 10 Terror”, “Clássicos para ver no fim de semana” ou “Maratona de Férias”!
                            </Typography>
                        </Box>
                    ) : (
                        <Stack spacing={2.5}>
                            {lists.map(list => (
                                <Box key={list.id} className='np-card'>
                                    <Stack direction='row' justifyContent='space-between' alignItems='center' sx={{ mb: 1.5 }}>
                                        <Box>
                                            <Typography variant='h6' sx={{ fontWeight: 800 }}>{list.title}</Typography>
                                            {list.description && (
                                                <Typography variant='caption' sx={{ color: '#9ab6d6' }}>{list.description}</Typography>
                                            )}
                                        </Box>
                                        <Stack direction='row' spacing={1} alignItems='center'>
                                            <Avatar src={resolveServerAssetUrl(list.owner.avatarUrl)} sx={{ width: 26, height: 26 }} />
                                            <Chip size='small' label={`${list.itemCount} título(s)`} sx={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff' }} />
                                            <IconButton size='small' onClick={() => handleDeleteList(list.id)} sx={{ color: '#8faac9' }}>
                                                <Delete fontSize='small' />
                                            </IconButton>
                                        </Stack>
                                    </Stack>
                                    {list.items.length > 0 && (
                                        <Box className='np-poster-grid'>
                                            {list.items.map(it => (
                                                <MediaPosterCard key={`${it.media.mediaType}_${it.media.tmdbId}`} media={it.media} />
                                            ))}
                                        </Box>
                                    )}
                                </Box>
                            ))}
                        </Stack>
                    )}
                </Box>
            )}

            {/* Create list dialog */}
            <Dialog
                open={newListOpen}
                onClose={() => setNewListOpen(false)}
                maxWidth='xs'
                fullWidth
                PaperProps={{
                    sx: {
                        background: 'linear-gradient(160deg, #0d2042, #09152b)',
                        border: '1px solid rgba(60,153,212,0.4)',
                        borderRadius: 3,
                        color: '#fff'
                    }
                }}
            >
                <DialogTitle sx={{ fontWeight: 800, color: '#ff9b26' }}>Nova Lista</DialogTitle>
                <DialogContent>
                    <TextField
                        fullWidth
                        size='small'
                        label='Nome da lista'
                        value={newListTitle}
                        onChange={e => setNewListTitle(e.target.value)}
                        sx={{ mt: 1, mb: 2 }}
                    />
                    <TextField
                        fullWidth
                        size='small'
                        multiline
                        rows={2}
                        label='Descrição (opcional)'
                        value={newListDesc}
                        onChange={e => setNewListDesc(e.target.value)}
                    />
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setNewListOpen(false)} sx={{ color: '#9ab6d6', textTransform: 'none' }}>Cancelar</Button>
                    <Button
                        variant='contained'
                        onClick={handleCreateList}
                        disabled={!newListTitle.trim()}
                        sx={{ backgroundColor: '#ff9b26', color: '#0b1b36', fontWeight: 800, textTransform: 'none' }}
                    >
                        Criar Lista
                    </Button>
                </DialogActions>
            </Dialog>

            <WatchSessionModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                onSaved={() => {
                    setToast('Sessão registrada no diário!');
                    loadAll();
                }}
            />

            <Snackbar open={Boolean(toast)} autoHideDuration={3500} onClose={() => setToast(null)} message={toast} />
        </NitroPlayShell>
    );
};

export default DiaryPage;
