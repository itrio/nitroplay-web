import CheckCircle from '@mui/icons-material/CheckCircle';
import Delete from '@mui/icons-material/Delete';
import PlayArrow from '@mui/icons-material/PlayArrow';
import ThumbDown from '@mui/icons-material/ThumbDown';
import ThumbUp from '@mui/icons-material/ThumbUp';
import Avatar from '@mui/material/Avatar';
import AvatarGroup from '@mui/material/AvatarGroup';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useApi } from 'hooks/useApi';

import { formatRelativeDate, nitroPlayApi, resolveServerAssetUrl } from '../api';
import NitroPlayShell from '../components/NitroPlayShell';
import type { MediaRequest } from '../types';

const STATUS_TABS = [
    { key: 'pending', label: 'Pendentes' },
    { key: 'approved', label: 'Aprovados' },
    { key: 'available', label: 'Disponíveis' },
    { key: 'declined', label: 'Recusados' },
    { key: 'all', label: 'Todos' }
];

function getStatusColor(status: string): { bg: string; fg: string; label: string } {
    switch (status) {
        case 'available':
            return { bg: '#2ee58d', fg: '#0b1b36', label: 'Disponível' };
        case 'approved':
            return { bg: '#3c99d4', fg: '#0b1b36', label: 'Aprovado' };
        case 'declined':
            return { bg: '#e05263', fg: '#fff', label: 'Recusado' };
        default:
            return { bg: '#ff9b26', fg: '#0b1b36', label: 'Pendente' };
    }
}

const RequestsPage: React.FC = () => {
    const { user } = useApi();
    const navigate = useNavigate();
    const isAdmin = Boolean(user && user.Policy && user.Policy.IsAdministrator);
    const currentUserNorm = user && user.Id ? user.Id.replace(/-/g, '').toLowerCase() : '';

    const [ statusTab, setStatusTab ] = useState<string>('pending');
    const [ requests, setRequests ] = useState<MediaRequest[]>([]);
    const [ loading, setLoading ] = useState<boolean>(true);
    const [ toast, setToast ] = useState<string | null>(null);

    const loadRequests = useCallback(async () => {
        setLoading(true);
        try {
            const list = await nitroPlayApi.listRequests(statusTab);
            setRequests(list || []);
        } catch {
            // ignore
        } finally {
            setLoading(false);
        }
    }, [ statusTab ]);

    useEffect(() => {
        loadRequests();
    }, [ loadRequests ]);

    const handleToggleVote = async (id: string) => {
        try {
            const updated = await nitroPlayApi.toggleRequestVote(id);
            setRequests(prev => prev.map(r => (r.id === id ? updated : r)));
        } catch {
            setToast('Não foi possível atualizar o voto.');
        }
    };

    const handleAdminStatus = async (req: MediaRequest, nextStatus: string) => {
        let adminNote: string | undefined;
        if (nextStatus === 'declined') {
            const input = window.prompt('Motivo da recusa (opcional):') || '';
            adminNote = input.trim() || undefined;
        }
        try {
            await nitroPlayApi.updateRequestStatus(req.id, nextStatus, adminNote);
            setToast(`Pedido "${req.media.title}" atualizado para ${getStatusColor(nextStatus).label}!`);
            loadRequests();
        } catch {
            setToast('Erro ao atualizar status do pedido.');
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Remover este pedido?')) return;
        try {
            await nitroPlayApi.deleteRequest(id);
            setRequests(prev => prev.filter(r => r.id !== id));
            setToast('Pedido removido.');
        } catch {
            setToast('Erro ao remover pedido.');
        }
    };

    return (
        <NitroPlayShell
            rightAction={
                <Button
                    component={Link}
                    to='/nitroplay/discover'
                    variant='contained'
                    size='small'
                    sx={{
                        backgroundColor: '#ff9b26',
                        color: '#0b1b36',
                        fontWeight: 800,
                        textTransform: 'none',
                        borderRadius: '10px'
                    }}
                >
                    + Pedir novo título
                </Button>
            }
        >
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
                {STATUS_TABS.map(tab => (
                    <Chip
                        key={tab.key}
                        label={tab.label}
                        onClick={() => setStatusTab(tab.key)}
                        variant={statusTab === tab.key ? 'filled' : 'outlined'}
                        sx={{
                            fontWeight: statusTab === tab.key ? 800 : 500,
                            color: statusTab === tab.key ? '#0b1b36' : '#d6e5f5',
                            backgroundColor: statusTab === tab.key ? '#ff9b26' : 'rgba(255,255,255,0.04)',
                            borderColor: 'rgba(255,155,38,0.4)'
                        }}
                    />
                ))}
            </Box>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress sx={{ color: '#ff9b26' }} />
                </Box>
            ) : requests.length === 0 ? (
                <Box className='np-card' sx={{ textAlign: 'center', py: 6 }}>
                    <Typography variant='h6' sx={{ fontWeight: 700, mb: 1 }}>
                        Nenhum pedido nesta fila.
                    </Typography>
                    <Typography variant='body2' sx={{ color: '#9ab6d6', mb: 2 }}>
                        Quer assistir algo que ainda não está na NitroPlay? Procure em Descobrir e envie um pedido!
                    </Typography>
                    <Button
                        component={Link}
                        to='/nitroplay/discover'
                        variant='contained'
                        sx={{ backgroundColor: '#ff9b26', color: '#0b1b36', fontWeight: 800, textTransform: 'none' }}
                    >
                        Ir para Descobrir
                    </Button>
                </Box>
            ) : (
                <Stack spacing={2}>
                    {requests.map(req => {
                        const st = getStatusColor(req.status);
                        const canDelete = isAdmin || req.requestedBy.id.replace(/-/g, '').toLowerCase() === currentUserNorm;
                        return (
                            <Box key={req.id} className='np-card'>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                                    {req.media.posterUrl && (
                                        <Box
                                            component='img'
                                            src={resolveServerAssetUrl(req.media.posterUrl)}
                                            alt={req.media.title}
                                            onClick={() => navigate(`/nitroplay/title/${req.media.mediaType}/${req.media.tmdbId}`)}
                                            sx={{
                                                width: 78,
                                                height: 116,
                                                borderRadius: 2,
                                                objectFit: 'cover',
                                                cursor: 'pointer',
                                                flexShrink: 0
                                            }}
                                        />
                                    )}

                                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                        <Stack direction='row' alignItems='center' spacing={1} flexWrap='wrap'>
                                            <Typography
                                                variant='h6'
                                                onClick={() => navigate(`/nitroplay/title/${req.media.mediaType}/${req.media.tmdbId}`)}
                                                sx={{ fontWeight: 800, cursor: 'pointer', '&:hover': { color: '#ff9b26' } }}
                                            >
                                                {req.media.title}
                                            </Typography>
                                            {req.media.releaseYear && (
                                                <Typography variant='body2' sx={{ color: '#8faac9' }}>
                                                    ({req.media.releaseYear})
                                                </Typography>
                                            )}
                                            <Chip
                                                size='small'
                                                label={st.label}
                                                sx={{ backgroundColor: st.bg, color: st.fg, fontWeight: 800, height: 22 }}
                                            />
                                        </Stack>

                                        <Typography variant='caption' sx={{ color: '#9ab6d6', display: 'block', mt: 0.4 }}>
                                            Pedido por <strong>{req.requestedBy.name}</strong> · {formatRelativeDate(req.createdAtUtc)}
                                        </Typography>

                                        {req.note && (
                                            <Typography variant='body2' sx={{ color: '#dbe8f7', mt: 0.8, fontStyle: 'italic' }}>
                                                “{req.note}”
                                            </Typography>
                                        )}

                                        {req.adminNote && (
                                            <Typography variant='caption' sx={{ color: '#ffba52', display: 'block', mt: 0.6 }}>
                                                Nota do admin: {req.adminNote}
                                            </Typography>
                                        )}

                                        <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.3 }} flexWrap='wrap'>
                                            <Button
                                                size='small'
                                                variant={req.hasMyVote ? 'contained' : 'outlined'}
                                                startIcon={<ThumbUp fontSize='small' />}
                                                onClick={() => handleToggleVote(req.id)}
                                                sx={{
                                                    textTransform: 'none',
                                                    fontWeight: 700,
                                                    backgroundColor: req.hasMyVote ? '#3c99d4' : 'transparent',
                                                    color: req.hasMyVote ? '#0b1b36' : '#8fd3ff',
                                                    borderColor: '#3c99d4'
                                                }}
                                            >
                                                +1 Eu quero ({req.voteCount})
                                            </Button>

                                            {req.voters && req.voters.length > 0 && (
                                                <AvatarGroup max={6} sx={{ '& .MuiAvatar-root': { width: 26, height: 26, fontSize: 12 } }}>
                                                    {req.voters.map(v => (
                                                        <Avatar key={v.id} src={resolveServerAssetUrl(v.avatarUrl)} title={v.name}>
                                                            {v.name.charAt(0).toUpperCase()}
                                                        </Avatar>
                                                    ))}
                                                </AvatarGroup>
                                            )}

                                            {req.fulfilledJellyfinItemId && (
                                                <Button
                                                    size='small'
                                                    variant='contained'
                                                    startIcon={<PlayArrow fontSize='small' />}
                                                    component={Link}
                                                    to={`/details?id=${req.fulfilledJellyfinItemId}`}
                                                    sx={{
                                                        backgroundColor: '#2ee58d',
                                                        color: '#0b1b36',
                                                        fontWeight: 800,
                                                        textTransform: 'none'
                                                    }}
                                                >
                                                    Assistir agora
                                                </Button>
                                            )}
                                        </Stack>
                                    </Box>

                                    {/* Admin controls */}
                                    <Stack direction={{ xs: 'row', sm: 'column' }} spacing={0.8} alignItems='flex-end'>
                                        {isAdmin && req.status === 'pending' && (
                                            <Button
                                                size='small'
                                                variant='outlined'
                                                onClick={() => handleAdminStatus(req, 'approved')}
                                                sx={{ textTransform: 'none', borderColor: '#3c99d4', color: '#8fd3ff' }}
                                            >
                                                Aprovar
                                            </Button>
                                        )}
                                        {isAdmin && req.status !== 'available' && (
                                            <Button
                                                size='small'
                                                variant='contained'
                                                startIcon={<CheckCircle fontSize='small' />}
                                                onClick={() => handleAdminStatus(req, 'available')}
                                                sx={{ textTransform: 'none', backgroundColor: '#2ee58d', color: '#0b1b36', fontWeight: 700 }}
                                            >
                                                Disponível
                                            </Button>
                                        )}
                                        {isAdmin && req.status !== 'declined' && req.status !== 'available' && (
                                            <Button
                                                size='small'
                                                variant='outlined'
                                                color='error'
                                                startIcon={<ThumbDown fontSize='small' />}
                                                onClick={() => handleAdminStatus(req, 'declined')}
                                                sx={{ textTransform: 'none' }}
                                            >
                                                Recusar
                                            </Button>
                                        )}
                                        {canDelete && (
                                            <IconButton size='small' onClick={() => handleDelete(req.id)} sx={{ color: '#8faac9' }} title='Excluir pedido'>
                                                <Delete fontSize='small' />
                                            </IconButton>
                                        )}
                                    </Stack>
                                </Stack>
                            </Box>
                        );
                    })}
                </Stack>
            )}

            <Snackbar
                open={Boolean(toast)}
                autoHideDuration={4000}
                onClose={() => setToast(null)}
                message={toast}
            />
        </NitroPlayShell>
    );
};

export default RequestsPage;
