import AddCircleOutline from '@mui/icons-material/AddCircleOutline';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Movie from '@mui/icons-material/Movie';
import PlayArrow from '@mui/icons-material/PlayArrow';
import Star from '@mui/icons-material/Star';
import ThumbUp from '@mui/icons-material/ThumbUp';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import React from 'react';
import { useNavigate } from 'react-router-dom';

import { resolveServerAssetUrl } from '../api';
import type { MediaSummary } from '../types';

interface MediaPosterCardProps {
    media: MediaSummary;
    onRequest?: (media: MediaSummary) => void;
    onLogWatch?: (media: MediaSummary) => void;
}

export const MediaPosterCard: React.FC<MediaPosterCardProps> = ({
    media,
    onRequest,
    onLogWatch
}) => {
    const navigate = useNavigate();

    const openDetail = () => {
        navigate(`/nitroplay/title/${media.mediaType}/${media.tmdbId}`);
    };

    const handleActionClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (media.isAvailableInLibrary && media.jellyfinItemId) {
            navigate(`/details?id=${media.jellyfinItemId}`);
        } else if (onRequest) {
            onRequest(media);
        } else {
            openDetail();
        }
    };

    return (
        <Box className='np-poster-card' onClick={openDetail}>
            <Box className='np-poster-img-wrap'>
                {media.posterUrl ? (
                    <img src={resolveServerAssetUrl(media.posterUrl)} alt={media.title} loading='lazy' />
                ) : (
                    <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4b6c94' }}>
                        <Movie sx={{ fontSize: 48 }} />
                    </Box>
                )}

                {/* Availability / Request status badge */}
                <Box sx={{ position: 'absolute', top: 8, left: 8, display: 'flex', gap: 0.5 }}>
                    {media.isAvailableInLibrary ? (
                        <Chip
                            size='small'
                            icon={<CheckCircle sx={{ color: '#0b1b36 !important', fontSize: 14 }} />}
                            label='Disponível'
                            sx={{
                                height: 22,
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                backgroundColor: '#2ee58d',
                                color: '#0b1b36'
                            }}
                        />
                    ) : media.activeRequest ? (
                        <Chip
                            size='small'
                            label={media.activeRequest.status === 'approved' ? 'Aprovado' : `Pedido (${media.activeRequest.voteCount})`}
                            sx={{
                                height: 22,
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                backgroundColor: '#ff9b26',
                                color: '#0b1b36'
                            }}
                        />
                    ) : null}
                </Box>

                {/* Friends rating or TMDB rating */}
                {(media.friendsAverageRating || media.tmdbRating) && (
                    <Box
                        sx={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            px: 0.8,
                            py: 0.25,
                            borderRadius: 1.2,
                            backgroundColor: 'rgba(11, 27, 54, 0.86)',
                            border: '1px solid rgba(255,155,38,0.45)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.3
                        }}
                    >
                        <Star sx={{ fontSize: 13, color: '#ff9b26' }} />
                        <Typography variant='caption' sx={{ fontWeight: 800, fontSize: '0.72rem', color: '#fff' }}>
                            {media.friendsAverageRating
                                ? `${media.friendsAverageRating.toFixed(1)}/5`
                                : `${(media.tmdbRating || 0).toFixed(1)}`}
                        </Typography>
                    </Box>
                )}
            </Box>

            <Box sx={{ p: 1.2, display: 'flex', flexDirection: 'column', flexGrow: 1, justifyContent: 'space-between', gap: 1 }}>
                <Box>
                    <Typography
                        variant='body2'
                        sx={{
                            fontWeight: 700,
                            color: '#fff',
                            lineHeight: 1.25,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden'
                        }}
                    >
                        {media.title}
                    </Typography>
                    <Typography variant='caption' sx={{ color: '#8faac9' }}>
                        {media.mediaType === 'tv' ? 'Série' : 'Filme'}
                        {media.releaseYear ? ` · ${media.releaseYear}` : ''}
                    </Typography>
                </Box>

                <Box sx={{ display: 'flex', gap: 0.6 }}>
                    <Button
                        fullWidth
                        size='small'
                        variant='contained'
                        onClick={handleActionClick}
                        startIcon={
                            media.isAvailableInLibrary
                                ? <PlayArrow fontSize='small' />
                                : media.activeRequest
                                    ? <ThumbUp sx={{ fontSize: '14px !important' }} />
                                    : <AddCircleOutline sx={{ fontSize: '15px !important' }} />
                        }
                        sx={{
                            textTransform: 'none',
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            py: 0.4,
                            backgroundColor: media.isAvailableInLibrary ? '#2ee58d' : media.activeRequest ? '#3c99d4' : '#ff9b26',
                            color: '#0b1b36',
                            '&:hover': {
                                backgroundColor: media.isAvailableInLibrary ? '#54ee9f' : media.activeRequest ? '#59aee3' : '#ffad47'
                            }
                        }}
                    >
                        {media.isAvailableInLibrary
                            ? 'Assistir'
                            : media.activeRequest
                                ? (media.activeRequest.hasMyVote ? `Votado (${media.activeRequest.voteCount})` : `+1 (${media.activeRequest.voteCount})`)
                                : 'Pedir'}
                    </Button>
                    {onLogWatch && (
                        <Button
                            size='small'
                            variant='outlined'
                            onClick={e => {
                                e.stopPropagation();
                                onLogWatch(media);
                            }}
                            title='Registrar no Diário'
                            sx={{
                                minWidth: 34,
                                px: 0.6,
                                borderColor: 'rgba(255,255,255,0.2)',
                                color: '#ffba52'
                            }}
                        >
                            ★
                        </Button>
                    )}
                </Box>
            </Box>
        </Box>
    );
};

export default MediaPosterCard;
