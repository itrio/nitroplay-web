import Star from '@mui/icons-material/Star';
import StarBorder from '@mui/icons-material/StarBorder';
import StarHalf from '@mui/icons-material/StarHalf';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import React, { useState } from 'react';

interface StarRatingProps {
    value?: number | null;
    onChange?: (val: number | undefined) => void;
    readOnly?: boolean;
    size?: 'small' | 'medium' | 'large';
    scale?: 'stars_5' | 'score_10' | string;
    showLabel?: boolean;
}

const STARS = [ 1, 2, 3, 4, 5 ];

export function formatRatingText(value?: number | null, scale?: string): string {
    if (value === undefined || value === null || value <= 0) return '';
    if (scale === 'score_10') {
        const s10 = Math.round(value * 2 * 10) / 10;
        return `${s10}/10`;
    }
    return `${value.toFixed(1).replace(/\.0$/, '')}/5`;
}

export const StarRating: React.FC<StarRatingProps> = ({
    value,
    onChange,
    readOnly = false,
    size = 'medium',
    scale = 'stars_5',
    showLabel = true
}) => {
    const [ hoverValue, setHoverValue ] = useState<number | null>(null);
    const displayVal = hoverValue !== null ? hoverValue : (value || 0);
    const iconSize = size === 'small' ? 18 : size === 'large' ? 32 : 24;

    const handleMouseMove = (starIndex: number, e: React.MouseEvent<HTMLSpanElement>) => {
        if (readOnly) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const isLeftHalf = (e.clientX - rect.left) < rect.width / 2;
        setHoverValue(isLeftHalf ? starIndex - 0.5 : starIndex);
    };

    const handleClick = (starIndex: number, e: React.MouseEvent<HTMLSpanElement>) => {
        if (readOnly || !onChange) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const isLeftHalf = (e.clientX - rect.left) < rect.width / 2;
        const nextVal = isLeftHalf ? starIndex - 0.5 : starIndex;
        if (value === nextVal) {
            onChange(undefined);
        } else {
            onChange(nextVal);
        }
    };

    return (
        <Box
            sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
            onMouseLeave={() => setHoverValue(null)}
        >
            <Box sx={{ display: 'inline-flex', alignItems: 'center' }}>
                {STARS.map(star => {
                    const isFull = displayVal >= star;
                    const isHalf = !isFull && displayVal >= star - 0.5;
                    return (
                        <Box
                            component='span'
                            key={star}
                            onMouseMove={e => handleMouseMove(star, e)}
                            onClick={e => handleClick(star, e)}
                            sx={{
                                display: 'inline-flex',
                                cursor: readOnly ? 'default' : 'pointer',
                                color: (isFull || isHalf) ? '#ff9b26' : 'rgba(255,255,255,0.28)',
                                transition: 'transform 0.12s ease',
                                '&:hover': readOnly ? {} : { transform: 'scale(1.18)' }
                            }}
                        >
                            {isFull ? (
                                <Star sx={{ fontSize: iconSize }} />
                            ) : isHalf ? (
                                <StarHalf sx={{ fontSize: iconSize }} />
                            ) : (
                                <StarBorder sx={{ fontSize: iconSize }} />
                            )}
                        </Box>
                    );
                })}
            </Box>
            {showLabel && displayVal > 0 && (
                <Typography
                    variant='caption'
                    sx={{
                        fontWeight: 700,
                        color: '#ffba52',
                        ml: 0.5,
                        fontSize: size === 'small' ? '0.78rem' : '0.9rem'
                    }}
                >
                    {formatRatingText(displayVal, scale)}
                </Typography>
            )}
        </Box>
    );
};

export default StarRating;
