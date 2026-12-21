import AdminPanelSettings from '@mui/icons-material/AdminPanelSettings';
import AutoStories from '@mui/icons-material/AutoStories';
import DynamicFeed from '@mui/icons-material/DynamicFeed';
import Explore from '@mui/icons-material/Explore';
import Inbox from '@mui/icons-material/Inbox';
import Person from '@mui/icons-material/Person';
import Tune from '@mui/icons-material/Tune';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import React from 'react';
import { Link, useLocation } from 'react-router-dom';

import { useApi } from 'hooks/useApi';

import '../nitroplay.scss';

interface NitroPlayShellProps {
    children: React.ReactNode;
    rightAction?: React.ReactNode;
}

const NAV_ITEMS = [
    { to: '/nitroplay/feed', label: 'Feed', icon: <DynamicFeed fontSize='small' /> },
    { to: '/nitroplay/discover', label: 'Descobrir', icon: <Explore fontSize='small' /> },
    { to: '/nitroplay/requests', label: 'Pedidos', icon: <Inbox fontSize='small' /> },
    { to: '/nitroplay/diary', label: 'Diário', icon: <AutoStories fontSize='small' /> },
    { to: '/nitroplay/profile', label: 'Perfil & Amigos', icon: <Person fontSize='small' /> },
    { to: '/nitroplay/settings', label: 'Preferências & Trakt', icon: <Tune fontSize='small' /> }
];

export const NitroPlayShell: React.FC<NitroPlayShellProps> = ({ children, rightAction }) => {
    const location = useLocation();
    const { user } = useApi();
    const isAdmin = Boolean(user && user.Policy && user.Policy.IsAdministrator);

    return (
        <Box className='np-shell'>
            <Box className='np-subnav'>
                {NAV_ITEMS.map(item => {
                    const active = location.pathname === item.to || location.pathname.indexOf(`${item.to}/`) === 0;
                    return (
                        <Button
                            key={item.to}
                            component={Link}
                            to={item.to}
                            startIcon={item.icon}
                            size='small'
                            variant={active ? 'contained' : 'text'}
                            sx={{
                                borderRadius: '10px',
                                textTransform: 'none',
                                fontWeight: active ? 700 : 500,
                                color: active ? '#0b1b36' : '#d8e6f8',
                                backgroundColor: active ? '#ff9b26' : 'transparent',
                                '&:hover': {
                                    backgroundColor: active ? '#ffa940' : 'rgba(60, 153, 212, 0.18)'
                                }
                            }}
                        >
                            {item.label}
                        </Button>
                    );
                })}

                {isAdmin && (
                    <Button
                        component={Link}
                        to='/nitroplay/admin'
                        startIcon={<AdminPanelSettings fontSize='small' />}
                        size='small'
                        variant={location.pathname === '/nitroplay/admin' ? 'contained' : 'text'}
                        sx={{
                            borderRadius: '10px',
                            textTransform: 'none',
                            fontWeight: location.pathname === '/nitroplay/admin' ? 700 : 500,
                            color: location.pathname === '/nitroplay/admin' ? '#0b1b36' : '#8fd3ff',
                            backgroundColor: location.pathname === '/nitroplay/admin' ? '#3c99d4' : 'transparent',
                            '&:hover': {
                                backgroundColor: location.pathname === '/nitroplay/admin' ? '#58aee4' : 'rgba(60, 153, 212, 0.22)'
                            }
                        }}
                    >
                        Admin
                    </Button>
                )}

                {rightAction && (
                    <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>
                        {rightAction}
                    </Box>
                )}
            </Box>

            {children}
        </Box>
    );
};

export default NitroPlayShell;
