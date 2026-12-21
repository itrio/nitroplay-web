import NotificationsActive from '@mui/icons-material/NotificationsActive';
import Save from '@mui/icons-material/Save';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { useEffect, useState } from 'react';

import { nitroPlayApi } from '../api';
import NitroPlayShell from '../components/NitroPlayShell';
import type { SocialAdminSettings } from '../types';

const AdminSettingsPage: React.FC = () => {
    const [ settings, setSettings ] = useState<SocialAdminSettings>({
        publicBaseUrl: 'https://nitroplay.c-lot.co',
        hasTmdbApiKey: false,
        tmdbLanguage: 'pt-BR',
        smtpEnabled: false,
        smtpPort: 587,
        smtpUseSsl: true,
        hasSmtpPassword: false,
        smtpFromName: 'NitroPlay',
        telegramEnabled: false,
        hasTelegramBotToken: false,
        evolutionApiEnabled: false,
        hasEvolutionApiKey: false,
        webhookEnabled: false
    });
    const [ loading, setLoading ] = useState(true);
    const [ saving, setSaving ] = useState(false);
    const [ testing, setTesting ] = useState(false);
    const [ msg, setMsg ] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [ testResults, setTestResults ] = useState<Record<string, string> | null>(null);

    useEffect(() => {
        nitroPlayApi.getAdminSettings()
            .then(setSettings)
            .catch(err => setMsg({ type: 'error', text: err instanceof Error ? err.message : 'Acesso restrito a administradores.' }))
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async () => {
        setSaving(true);
        setMsg(null);
        try {
            const updated = await nitroPlayApi.updateAdminSettings(settings);
            setSettings(updated);
            setMsg({ type: 'success', text: 'Configurações do NitroPlay Social salvas!' });
        } catch (err) {
            setMsg({ type: 'error', text: err instanceof Error ? err.message : 'Erro ao salvar configurações.' });
        } finally {
            setSaving(false);
        }
    };

    const handleTest = async () => {
        setTesting(true);
        setTestResults(null);
        try {
            const res = await nitroPlayApi.testAdminNotification();
            setTestResults(res);
        } catch (err) {
            setTestResults({ erro: err instanceof Error ? err.message : 'Falha ao testar canais.' });
        } finally {
            setTesting(false);
        }
    };

    return (
        <NitroPlayShell>
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress sx={{ color: '#ff9b26' }} />
                </Box>
            ) : (
                <Box className='np-card'>
                    <Typography variant='h5' sx={{ fontWeight: 900, color: '#ff9b26', mb: 0.5 }}>
                        ⚙️ Administração — NitroPlay Social & Pedidos
                    </Typography>
                    <Typography variant='body2' sx={{ color: '#9ab6d6', mb: 2.5 }}>
                        Configure o catálogo global TMDB, Trakt e os canais de notificação (Email SMTP, Telegram, WhatsApp via Evolution API e Webhook). Campos secretos já configurados são mantidos caso fiquem em branco.
                    </Typography>

                    {msg && <Alert severity={msg.type} sx={{ mb: 2 }}>{msg.text}</Alert>}

                    <Stack spacing={2.5}>
                        {/* General & TMDB */}
                        <Box>
                            <Typography variant='subtitle1' sx={{ fontWeight: 800, color: '#8fd3ff', mb: 1.2 }}>
                                🎬 Catálogo Global (TMDB) & Geral
                            </Typography>
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 1.5 }}>
                                <TextField
                                    label='URL Pública da NitroPlay'
                                    size='small'
                                    fullWidth
                                    value={settings.publicBaseUrl || ''}
                                    onChange={e => setSettings(s => ({ ...s, publicBaseUrl: e.target.value }))}
                                />
                                <TextField
                                    label='Idioma TMDB'
                                    size='small'
                                    sx={{ minWidth: 160 }}
                                    value={settings.tmdbLanguage || 'pt-BR'}
                                    onChange={e => setSettings(s => ({ ...s, tmdbLanguage: e.target.value }))}
                                />
                            </Stack>
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                                <TextField
                                    label={settings.hasTmdbApiKey ? 'TMDB API Key / Bearer Token (já configurada — digite para trocar)' : 'TMDB API Key (v3) ou Read Access Token (v4)'}
                                    size='small'
                                    fullWidth
                                    type='password'
                                    value={settings.tmdbApiKey || ''}
                                    onChange={e => setSettings(s => ({ ...s, tmdbApiKey: e.target.value }))}
                                />
                                {settings.hasTmdbApiKey && (
                                    <Chip label='TMDB Configurado ✓' sx={{ backgroundColor: '#2ee58d', color: '#0b1b36', fontWeight: 800 }} />
                                )}
                            </Stack>
                            <TextField
                                label='Trakt Client ID (opcional — para importar perfis públicos pelo username)'
                                size='small'
                                fullWidth
                                value={settings.traktClientId || ''}
                                onChange={e => setSettings(s => ({ ...s, traktClientId: e.target.value }))}
                                sx={{ mt: 1.5 }}
                            />
                        </Box>

                        <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />

                        {/* SMTP */}
                        <Box>
                            <Stack direction='row' alignItems='center' justifyContent='space-between' sx={{ mb: 1 }}>
                                <Typography variant='subtitle1' sx={{ fontWeight: 800, color: '#8fd3ff' }}>
                                    📧 Email (SMTP)
                                </Typography>
                                <FormControlLabel
                                    control={<Switch checked={settings.smtpEnabled} onChange={e => setSettings(s => ({ ...s, smtpEnabled: e.target.checked }))} />}
                                    label='Ativar SMTP'
                                />
                            </Stack>
                            <Stack spacing={1.5}>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField label='Host SMTP' size='small' fullWidth placeholder='smtp.gmail.com' value={settings.smtpHost || ''} onChange={e => setSettings(s => ({ ...s, smtpHost: e.target.value }))} />
                                    <TextField label='Porta' size='small' type='number' sx={{ width: 130 }} value={settings.smtpPort} onChange={e => setSettings(s => ({ ...s, smtpPort: parseInt(e.target.value, 10) || 587 }))} />
                                    <FormControlLabel control={<Switch checked={settings.smtpUseSsl} onChange={e => setSettings(s => ({ ...s, smtpUseSsl: e.target.checked }))} />} label='TLS/SSL' />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField label='Usuário SMTP' size='small' fullWidth value={settings.smtpUsername || ''} onChange={e => setSettings(s => ({ ...s, smtpUsername: e.target.value }))} />
                                    <TextField
                                        label={settings.hasSmtpPassword ? 'Senha SMTP (já salva — digite para trocar)' : 'Senha SMTP'}
                                        size='small'
                                        fullWidth
                                        type='password'
                                        value={settings.smtpPassword || ''}
                                        onChange={e => setSettings(s => ({ ...s, smtpPassword: e.target.value }))}
                                    />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField label='Email Remetente (From)' size='small' fullWidth placeholder='noreply@seudominio.com' value={settings.smtpFromEmail || ''} onChange={e => setSettings(s => ({ ...s, smtpFromEmail: e.target.value }))} />
                                    <TextField label='Nome Remetente' size='small' fullWidth value={settings.smtpFromName || 'NitroPlay'} onChange={e => setSettings(s => ({ ...s, smtpFromName: e.target.value }))} />
                                </Stack>
                            </Stack>
                        </Box>

                        <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />

                        {/* Telegram */}
                        <Box>
                            <Stack direction='row' alignItems='center' justifyContent='space-between' sx={{ mb: 1 }}>
                                <Typography variant='subtitle1' sx={{ fontWeight: 800, color: '#8fd3ff' }}>
                                    ✈️ Telegram Bot
                                </Typography>
                                <FormControlLabel
                                    control={<Switch checked={settings.telegramEnabled} onChange={e => setSettings(s => ({ ...s, telegramEnabled: e.target.checked }))} />}
                                    label='Ativar Telegram'
                                />
                            </Stack>
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                <TextField
                                    label={settings.hasTelegramBotToken ? 'Bot Token (já salvo — digite para trocar)' : 'Bot Token (@BotFather)'}
                                    size='small'
                                    fullWidth
                                    type='password'
                                    value={settings.telegramBotToken || ''}
                                    onChange={e => setSettings(s => ({ ...s, telegramBotToken: e.target.value }))}
                                />
                                <TextField
                                    label='Admin Chat ID (recebe novos pedidos)'
                                    size='small'
                                    fullWidth
                                    value={settings.telegramAdminChatId || ''}
                                    onChange={e => setSettings(s => ({ ...s, telegramAdminChatId: e.target.value }))}
                                />
                            </Stack>
                        </Box>

                        <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />

                        {/* WhatsApp Evolution API */}
                        <Box>
                            <Stack direction='row' alignItems='center' justifyContent='space-between' sx={{ mb: 1 }}>
                                <Typography variant='subtitle1' sx={{ fontWeight: 800, color: '#8fd3ff' }}>
                                    💬 WhatsApp (Evolution API)
                                </Typography>
                                <FormControlLabel
                                    control={<Switch checked={settings.evolutionApiEnabled} onChange={e => setSettings(s => ({ ...s, evolutionApiEnabled: e.target.checked }))} />}
                                    label='Ativar WhatsApp'
                                />
                            </Stack>
                            <Stack spacing={1.5}>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField label='URL da Evolution API' size='small' fullWidth placeholder='https://evo.seudominio.com' value={settings.evolutionApiUrl || ''} onChange={e => setSettings(s => ({ ...s, evolutionApiUrl: e.target.value }))} />
                                    <TextField label='Nome da Instância' size='small' fullWidth value={settings.evolutionInstanceName || ''} onChange={e => setSettings(s => ({ ...s, evolutionInstanceName: e.target.value }))} />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField
                                        label={settings.hasEvolutionApiKey ? 'API Key (já salva — digite para trocar)' : 'API Key Evolution'}
                                        size='small'
                                        fullWidth
                                        type='password'
                                        value={settings.evolutionApiKey || ''}
                                        onChange={e => setSettings(s => ({ ...s, evolutionApiKey: e.target.value }))}
                                    />
                                    <TextField label='WhatsApp Admin (DDI+DDD)' size='small' fullWidth placeholder='5511999999999' value={settings.adminWhatsAppPhone || ''} onChange={e => setSettings(s => ({ ...s, adminWhatsAppPhone: e.target.value }))} />
                                </Stack>
                            </Stack>
                        </Box>

                        <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />

                        {/* Webhook */}
                        <Box>
                            <Stack direction='row' alignItems='center' justifyContent='space-between' sx={{ mb: 1 }}>
                                <Typography variant='subtitle1' sx={{ fontWeight: 800, color: '#8fd3ff' }}>
                                    🔗 Webhook Genérico (Discord / n8n / Make)
                                </Typography>
                                <FormControlLabel
                                    control={<Switch checked={settings.webhookEnabled} onChange={e => setSettings(s => ({ ...s, webhookEnabled: e.target.checked }))} />}
                                    label='Ativar Webhook'
                                />
                            </Stack>
                            <TextField
                                label='URL do Webhook para novos pedidos'
                                size='small'
                                fullWidth
                                placeholder='https://discord.com/api/webhooks/...'
                                value={settings.adminWebhookUrl || ''}
                                onChange={e => setSettings(s => ({ ...s, adminWebhookUrl: e.target.value }))}
                            />
                        </Box>

                        {/* Actions */}
                        <Stack direction='row' spacing={2} flexWrap='wrap'>
                            <Button
                                variant='contained'
                                startIcon={saving ? <CircularProgress size={18} color='inherit' /> : <Save />}
                                onClick={handleSave}
                                disabled={saving}
                                sx={{ backgroundColor: '#ff9b26', color: '#0b1b36', fontWeight: 800, textTransform: 'none', px: 3 }}
                            >
                                Salvar Configurações
                            </Button>
                            <Button
                                variant='outlined'
                                startIcon={testing ? <CircularProgress size={18} color='inherit' /> : <NotificationsActive />}
                                onClick={handleTest}
                                disabled={testing}
                                sx={{ borderColor: '#3c99d4', color: '#8fd3ff', fontWeight: 700, textTransform: 'none' }}
                            >
                                Testar Canais de Notificação
                            </Button>
                        </Stack>

                        {testResults && (
                            <Alert severity='info'>
                                <strong>Resultado do teste:</strong>
                                {Object.keys(testResults).length === 0 ? (
                                    <Typography variant='caption' sx={{ display: 'block' }}>
                                        Nenhum canal externo está ativado e preenchido no momento.
                                    </Typography>
                                ) : (
                                    Object.keys(testResults).map(ch => (
                                        <Typography key={ch} variant='caption' sx={{ display: 'block' }}>
                                            • <strong>{ch.toUpperCase()}</strong>: {testResults[ch]}
                                        </Typography>
                                    ))
                                )}
                            </Alert>
                        )}
                    </Stack>
                </Box>
            )}
        </NitroPlayShell>
    );
};

export default AdminSettingsPage;
