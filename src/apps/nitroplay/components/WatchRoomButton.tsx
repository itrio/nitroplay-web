import Group from '@mui/icons-material/Group';
import GroupOutlined from '@mui/icons-material/GroupOutlined';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import React, { useEffect, useState } from 'react';

import { useApi } from 'hooks/useApi';

import { nitroPlayApi } from '../api';
import type { ActiveWatchRoom } from '../types';
import { openWatchRoomDialog, WATCH_ROOM_UPDATED_EVENT } from './WatchRoomManager';

export const WatchRoomButton: React.FC = () => {
    const { user } = useApi();
    const [ room, setRoom ] = useState<ActiveWatchRoom | null>(null);

    useEffect(() => {
        if (!user) return;
        nitroPlayApi.getWatchRoom().then(setRoom).catch(() => undefined);

        const onUpdated = (e: Event) => {
            const custom = e as CustomEvent<ActiveWatchRoom>;
            if (custom.detail) {
                setRoom(custom.detail);
            }
        };
        window.addEventListener(WATCH_ROOM_UPDATED_EVENT, onUpdated);
        return () => window.removeEventListener(WATCH_ROOM_UPDATED_EVENT, onUpdated);
    }, [ user ]);

    if (!user) return null;

    if (room && room.isActive && room.companions.length > 0) {
        const names = room.companions.map(c => c.name).join(', ');
        return (
            <Tooltip title={`Sessão Coletiva ativa em ${room.locationLabel} com ${names}. Clique para alterar.`}>
                <Chip
                    size='small'
                    icon={<Group sx={{ color: '#0b1b36 !important', fontSize: 17 }} />}
                    label={`+${room.companions.length} · ${room.locationLabel}`}
                    onClick={openWatchRoomDialog}
                    sx={{
                        cursor: 'pointer',
                        backgroundColor: '#ff9b26',
                        color: '#0b1b36',
                        fontWeight: 800,
                        fontSize: '0.76rem',
                        maxWidth: 190,
                        '&:hover': { backgroundColor: '#ffad47' }
                    }}
                />
            </Tooltip>
        );
    }

    return (
        <Tooltip title='Sessão Coletiva — marcar quem está assistindo com você'>
            <IconButton
                size='large'
                color='inherit'
                aria-label='Sessão Coletiva'
                onClick={openWatchRoomDialog}
            >
                <GroupOutlined />
            </IconButton>
        </Tooltip>
    );
};

export default WatchRoomButton;
