import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { useApi } from 'hooks/useApi';

import { formatDateTimeBr, nitroPlayApi, resolveServerAssetUrl } from '../api';
import MediaPosterCard from '../components/MediaPosterCard';
import NitroPlayShell from '../components/NitroPlayShell';
import StarRating from '../components/StarRating';
import type { UserSocialProfile, UserSummary } from '../types';

const RATING_KEYS = [ '0.5', '1.0', '1.5', '2.0', '2.5', '3.0', '3.5', '4.0', '4.5', '5.0' ];

const ProfilePage: React.FC = () => {
    const { user } = useApi();
    const { userId } = useParams();
    const navigate = useNavigate();

    const targetId = userId || (user && user.Id) || '';
    const [ users, setUsers ] = useState<UserSummary[]>([]);
    const [ profile, setProfile ] = useState<UserSocialProfile | null>(null);
    const [ loading, setLoading ] = useState(true);

    useEffect(() => {
        nitroPlayApi.getUsers().then(setUsers).catch(() => undefined);
    }, []);

    useEffect(() => {
        if (!targetId) return;
        setLoading(true);
        nitroPlayApi.getUserProfile(targetId)
            .then(setProfile)
            .catch(() => undefined)
            .finally(() => setLoading(false));
    }, [ targetId ]);

    const maxHist = profile
        ? RATING_KEYS.reduce((mx, k) => Math.max(mx, (profile.ratingDistribution && profile.ratingDistribution[k]) || 0), 1)
        : 1;

    return (
        <NitroPlayShell>
            {/* Friends switcher */}
            {users.length > 0 && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
                    {users.map(u => {
                        const active = u.id.replace(/-/g, '').toLowerCase() === targetId.replace(/-/g, '').toLowerCase();
                        return (
                            <Chip
                                key={u.id}
                                avatar={<Avatar src={resolveServerAssetUrl(u.avatarUrl)}>{u.name.charAt(0).toUpperCase()}</Avatar>}
                                label={u.name}
                                onClick={() => navigate(`/nitroplay/profile/${u.id}`)}
                                variant={active ? 'filled' : 'outlined'}
                                sx={{
                                    fontWeight: active ? 800 : 500,
                                    color: active ? '#0b1b36' : '#e0ecfa',
                                    backgroundColor: active ? '#ff9b26' : 'rgba(255,255,255,0.04)',
                                    borderColor: active ? '#ff9b26' : 'rgba(255,255,255,0.22)'
                                }}
                            />
                        );
                    })}
                </Box>
            )}

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
                    <CircularProgress sx={{ color: '#ff9b26' }} />
                </Box>
            ) : !profile ? (
                <Box className='np-card' sx={{ textAlign: 'center', py: 6 }}>
                    <Typography variant='h6'>Perfil não encontrado.</Typography>
                </Box>
            ) : (
                <Stack spacing={3}>
                    {/* Profile Header */}
                    <Box className='np-card'>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems='center'>
                            <Avatar
                                src={resolveServerAssetUrl(profile.user.avatarUrl)}
                                sx={{ width: 88, height: 88, fontSize: 34, border: '3px solid #ff9b26' }}
                            >
                                {profile.user.name.charAt(0).toUpperCase()}
                            </Avatar>
                            <Box sx={{ flexGrow: 1, textAlign: { xs: 'center', sm: 'left' } }}>
                                <Stack direction='row' spacing={1} alignItems='center' justifyContent={{ xs: 'center', sm: 'flex-start' }}>
                                    <Typography variant='h4' sx={{ fontWeight: 900 }}>{profile.user.name}</Typography>
                                    {profile.user.isAdmin && (
                                        <Chip size='small' label='Admin' sx={{ backgroundColor: '#3c99d4', color: '#0b1b36', fontWeight: 800 }} />
                                    )}
                                </Stack>
                                {profile.bio && (
                                    <Typography variant='body2' sx={{ color: '#c6daef', mt: 0.6 }}>
                                        {profile.bio}
                                    </Typography>
                                )}
                                {profile.compatibilityPercent !== undefined && profile.compatibilityPercent !== null && (
                                    <Stack direction='row' spacing={1} sx={{ mt: 1.2 }} justifyContent={{ xs: 'center', sm: 'flex-start' }} flexWrap='wrap'>
                                        <Chip
                                            label={`🎯 ${profile.compatibilityPercent}% de compatibilidade de gosto`}
                                            sx={{ backgroundColor: 'rgba(46,229,141,0.2)', color: '#2ee58d', fontWeight: 800 }}
                                        />
                                        <Chip
                                            label={`${profile.commonTitlesWithViewer || 0} título(s) em comum`}
                                            sx={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#d8e6f8' }}
                                        />
                                    </Stack>
                                )}
                            </Box>
                        </Stack>

                        {/* Stats Row */}
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
                                gap: 1.5,
                                mt: 3
                            }}
                        >
                            {[
                                { label: 'Filmes', val: profile.moviesWatched },
                                { label: 'Séries', val: profile.seriesWatched },
                                { label: 'Em Grupo', val: profile.groupSessionsCount },
                                { label: 'Horas Assistidas', val: `${Math.round(profile.totalMinutesWatched / 60)}h` },
                                { label: 'Nota Média', val: profile.averageRating ? `${profile.averageRating.toFixed(1)} ★` : '—' },
                                { label: 'Quero Ver', val: profile.watchlistCount }
                            ].map(st => (
                                <Box
                                    key={st.label}
                                    sx={{
                                        p: 1.5,
                                        borderRadius: 2,
                                        textAlign: 'center',
                                        backgroundColor: 'rgba(255,255,255,0.04)',
                                        border: '1px solid rgba(60,153,212,0.18)'
                                    }}
                                >
                                    <Typography variant='h5' sx={{ fontWeight: 900, color: '#ff9b26' }}>
                                        {st.val}
                                    </Typography>
                                    <Typography variant='caption' sx={{ color: '#9ab6d6' }}>
                                        {st.label}
                                    </Typography>
                                </Box>
                            ))}
                        </Box>
                    </Box>

                    {/* Rating histogram */}
                    {profile.ratingsCount > 0 && (
                        <Box className='np-card'>
                            <Typography variant='subtitle1' sx={{ fontWeight: 800, mb: 2 }}>
                                Distribuição de Notas ({profile.ratingsCount} avaliações)
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 110 }}>
                                {RATING_KEYS.map(k => {
                                    const count = (profile.ratingDistribution && profile.ratingDistribution[k]) || 0;
                                    const pct = Math.max(6, Math.round((count / maxHist) * 100));
                                    return (
                                        <Box key={k} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                                            <Typography variant='caption' sx={{ fontSize: '0.7rem', color: '#ffba52' }}>
                                                {count > 0 ? count : ''}
                                            </Typography>
                                            <Box
                                                sx={{
                                                    width: '100%',
                                                    maxWidth: 38,
                                                    height: `${pct * 0.72}px`,
                                                    borderRadius: '6px 6px 2px 2px',
                                                    background: count > 0 ? 'linear-gradient(180deg, #ff9b26, #3c99d4)' : 'rgba(255,255,255,0.07)'
                                                }}
                                            />
                                            <Typography variant='caption' sx={{ fontSize: '0.7rem', color: '#9ab6d6' }}>
                                                {k.replace('.0', '')}★
                                            </Typography>
                                        </Box>
                                    );
                                })}
                            </Box>
                        </Box>
                    )}

                    {/* Recent Diary */}
                    <Box className='np-card'>
                        <Typography variant='h6' sx={{ fontWeight: 800, mb: 1.5 }}>
                            Últimos no Diário
                        </Typography>
                        {profile.recentDiary.length === 0 ? (
                            <Typography variant='body2' sx={{ color: '#9ab6d6' }}>Nenhum registro recente.</Typography>
                        ) : (
                            <Stack spacing={1.2}>
                                {profile.recentDiary.map(s => {
                                    const p = s.participants.find(x => x.user.id === profile.user.id);
                                    return (
                                        <Link
                                            key={s.id}
                                            to={`/nitroplay/session/${s.id}`}
                                            style={{ textDecoration: 'none', color: 'inherit' }}
                                        >
                                            <Box
                                                sx={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 1.5,
                                                    p: 1,
                                                    borderRadius: 2,
                                                    backgroundColor: 'rgba(255,255,255,0.03)',
                                                    '&:hover': { backgroundColor: 'rgba(60,153,212,0.14)' }
                                                }}
                                            >
                                                {s.media.posterUrl && (
                                                    <Box
                                                        component='img'
                                                        src={resolveServerAssetUrl(s.media.posterUrl)}
                                                        alt={s.media.title}
                                                        sx={{ width: 42, height: 62, borderRadius: 1, objectFit: 'cover' }}
                                                    />
                                                )}
                                                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                                    <Typography variant='body2' sx={{ fontWeight: 700 }} noWrap>{s.media.title}</Typography>
                                                    <Typography variant='caption' sx={{ color: '#8faac9' }}>
                                                        {formatDateTimeBr(s.watchedAtUtc)}
                                                        {s.location ? ` · 📍 ${s.location}` : ''}
                                                    </Typography>
                                                </Box>
                                                {p && p.rating ? <StarRating value={p.rating} readOnly size='small' /> : null}
                                            </Box>
                                        </Link>
                                    );
                                })}
                            </Stack>
                        )}
                    </Box>

                    {/* Watchlist Preview */}
                    {profile.watchlistPreview.length > 0 && (
                        <Box className='np-card'>
                            <Typography variant='h6' sx={{ fontWeight: 800, mb: 1.5 }}>
                                Quero Ver ({profile.watchlistCount})
                            </Typography>
                            <Box className='np-poster-grid'>
                                {profile.watchlistPreview.map(m => (
                                    <MediaPosterCard key={`${m.mediaType}_${m.tmdbId}`} media={m} />
                                ))}
                            </Box>
                        </Box>
                    )}
                </Stack>
            )}
        </NitroPlayShell>
    );
};

export default ProfilePage;
