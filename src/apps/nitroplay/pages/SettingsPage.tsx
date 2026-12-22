import CloudUpload from '@mui/icons-material/CloudUpload';
import Save from '@mui/icons-material/Save';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { useEffect, useState } from 'react';

import { nitroPlayApi } from '../api';
import NitroPlayShell from '../components/NitroPlayShell';
import type { DeviceLocation, TraktImportItem, TraktImportResult, UserNotificationPrefs } from '../types';

function parseTraktJsonExport(rawText: string): TraktImportItem[] {
    const parsed = JSON.parse(rawText);
    const arr = Array.isArray(parsed) ? parsed : [];
    const items: TraktImportItem[] = [];

    for (let i = 0; i < arr.length; i++) {
        const entry = arr[i];
        if (!entry || typeof entry !== 'object') continue;
        const type = entry.type || (entry.show ? 'show' : 'movie');
        const mediaNode = entry.movie || entry.show || entry;
        const ids = mediaNode && mediaNode.ids ? mediaNode.ids : {};
        const tmdbId = parseInt(String(ids.tmdb || entry.tmdbId || 0), 10);
        if (!tmdbId || tmdbId <= 0) continue;

        items.push({
            tmdbId,
            mediaType: type === 'show' || type === 'tv' ? 'tv' : 'movie',
            title: mediaNode.title || entry.title,
            releaseYear: mediaNode.year || entry.releaseYear,
            watchedAtUtc: entry.watched_at || entry.last_watched_at || entry.rated_at || entry.watchedAtUtc,
            rating: typeof entry.rating === 'number' ? entry.rating : undefined,
            addToWatchlistOnly: Boolean(entry.listed_at && !entry.watched_at && !entry.last_watched_at && !entry.rating)
        });
    }

    return items;
}

const SettingsPage: React.FC = () => {
    const [ prefs, setPrefs ] = useState<UserNotificationPrefs>({
        notifyInApp: true,
        notifyEmail: true,
        notifyExternal: true,
        ratingScale: 'stars_5',
        savedLocations: [ 'Em casa', 'Cinema' ]
    });
    const [ locationsText, setLocationsText ] = useState('Em casa, Cinema');
    const [ loading, setLoading ] = useState(true);
    const [ saving, setSaving ] = useState(false);
    const [ msg, setMsg ] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const [ traktUser, setTraktUser ] = useState('');
    const [ importing, setImporting ] = useState(false);
    const [ importResult, setImportResult ] = useState<TraktImportResult | null>(null);
    const [ devices, setDevices ] = useState<DeviceLocation[]>([]);
    const [ deviceNames, setDeviceNames ] = useState<Record<string, string>>({});

    useEffect(() => {
        Promise.all([
            nitroPlayApi.getMyPreferences(),
            nitroPlayApi.listDevices().catch(() => [] as DeviceLocation[])
        ])
            .then(([ p, devs ]) => {
                setPrefs(p);
                setLocationsText((p.savedLocations || [ 'Em casa', 'Cinema' ]).join(', '));
                setDevices(devs || []);
                const map: Record<string, string> = {};
                (devs || []).forEach(d => {
                    map[d.deviceId] = d.customLocationName || d.effectiveLocation;
                });
                setDeviceNames(map);
            })
            .catch(() => undefined)
            .finally(() => setLoading(false));
    }, []);

    const handleRenameDevice = async (deviceId: string) => {
        const name = (deviceNames[deviceId] || '').trim();
        try {
            const updated = await nitroPlayApi.renameDevice(deviceId, name);
            setDevices(prev => prev.map(d => (d.deviceId === deviceId ? updated : d)));
            setMsg({ type: 'success', text: `Local do dispositivo salvo como "${updated.effectiveLocation}"!` });
        } catch {
            setMsg({ type: 'error', text: 'Não foi possível renomear o dispositivo.' });
        }
    };

    const handleSavePrefs = async () => {
        setSaving(true);
        setMsg(null);
        try {
            const savedLocations = locationsText
                .split(',')
                .map(s => s.trim())
                .filter(Boolean);
            const updated = await nitroPlayApi.updateMyPreferences({
                ...prefs,
                savedLocations: savedLocations.length > 0 ? savedLocations : [ 'Em casa', 'Cinema' ]
            });
            setPrefs(updated);
            setMsg({ type: 'success', text: 'Preferências salvas com sucesso!' });
        } catch (err) {
            setMsg({ type: 'error', text: err instanceof Error ? err.message : 'Erro ao salvar.' });
        } finally {
            setSaving(false);
        }
    };

    const handleImportByUsername = async () => {
        if (!traktUser.trim()) return;
        setImporting(true);
        setImportResult(null);
        try {
            const res = await nitroPlayApi.importTrakt(traktUser.trim(), []);
            setImportResult(res);
        } catch (err) {
            setImportResult({
                sessionsImported: 0,
                ratingsImported: 0,
                watchlistImported: 0,
                skippedDuplicates: 0,
                warnings: [ err instanceof Error ? err.message : 'Erro ao importar do Trakt.' ]
            });
        } finally {
            setImporting(false);
        }
    };

    const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        setImporting(true);
        setImportResult(null);
        try {
            const text = await file.text();
            const items = parseTraktJsonExport(text);
            const res = await nitroPlayApi.importTrakt(undefined, items);
            setImportResult(res);
        } catch (err) {
            setImportResult({
                sessionsImported: 0,
                ratingsImported: 0,
                watchlistImported: 0,
                skippedDuplicates: 0,
                warnings: [ err instanceof Error ? err.message : 'Arquivo JSON do Trakt inválido.' ]
            });
        } finally {
            setImporting(false);
            e.target.value = '';
        }
    };

    return (
        <NitroPlayShell>
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress sx={{ color: '#ff9b26' }} />
                </Box>
            ) : (
                <Stack spacing={3}>
                    {/* Personal Notification & Profile Preferences */}
                    <Box className='np-card'>
                        <Typography variant='h6' sx={{ fontWeight: 800, color: '#ff9b26', mb: 0.5 }}>
                            🔔 Minhas Notificações & Perfil
                        </Typography>
                        <Typography variant='body2' sx={{ color: '#9ab6d6', mb: 2.5 }}>
                            Informe seu email, Telegram ou WhatsApp para receber avisos quando amigos marcarem que assistiram um filme com você ou quando seu pedido chegar na NitroPlay!
                        </Typography>

                        {msg && <Alert severity={msg.type} sx={{ mb: 2 }}>{msg.text}</Alert>}

                        <Stack spacing={2}>
                            <TextField
                                label='Sua Bio no perfil NitroPlay'
                                size='small'
                                fullWidth
                                placeholder='Ex: Fã de sci-fi, terror clássico e pipoca com manteiga'
                                value={prefs.bio || ''}
                                onChange={e => setPrefs(p => ({ ...p, bio: e.target.value }))}
                            />

                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                <TextField
                                    label='Email para notificações'
                                    size='small'
                                    fullWidth
                                    placeholder='voce@email.com'
                                    value={prefs.email || ''}
                                    onChange={e => setPrefs(p => ({ ...p, email: e.target.value }))}
                                />
                                <TextField
                                    label='WhatsApp (com DDI + DDD)'
                                    size='small'
                                    fullWidth
                                    placeholder='5511999999999'
                                    value={prefs.whatsAppPhone || ''}
                                    onChange={e => setPrefs(p => ({ ...p, whatsAppPhone: e.target.value }))}
                                />
                            </Stack>

                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                <TextField
                                    label='Telegram Chat ID'
                                    size='small'
                                    fullWidth
                                    placeholder='Ex: 123456789'
                                    value={prefs.telegramChatId || ''}
                                    onChange={e => setPrefs(p => ({ ...p, telegramChatId: e.target.value }))}
                                />
                                <TextField
                                    label='Webhook Pessoal (Discord / n8n)'
                                    size='small'
                                    fullWidth
                                    placeholder='https://discord.com/api/webhooks/...'
                                    value={prefs.webhookUrl || ''}
                                    onChange={e => setPrefs(p => ({ ...p, webhookUrl: e.target.value }))}
                                />
                            </Stack>

                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                <TextField
                                    select
                                    label='Escala de Notas Preferida'
                                    size='small'
                                    fullWidth
                                    value={prefs.ratingScale || 'stars_5'}
                                    onChange={e => setPrefs(p => ({ ...p, ratingScale: e.target.value }))}
                                >
                                    <MenuItem value='stars_5'>Estrelas (0.5 a 5.0 ★)</MenuItem>
                                    <MenuItem value='score_10'>Nota 1 a 10 (ex: 8.5/10)</MenuItem>
                                </TextField>
                                <TextField
                                    label='Locais frequentes (separados por vírgula)'
                                    size='small'
                                    fullWidth
                                    value={locationsText}
                                    onChange={e => setLocationsText(e.target.value)}
                                />
                            </Stack>

                            <Stack direction='row' spacing={2} flexWrap='wrap'>
                                <FormControlLabel
                                    control={<Switch checked={prefs.notifyInApp} onChange={e => setPrefs(p => ({ ...p, notifyInApp: e.target.checked }))} />}
                                    label='Notificações no Sino (Web / TV)'
                                />
                                <FormControlLabel
                                    control={<Switch checked={prefs.notifyEmail} onChange={e => setPrefs(p => ({ ...p, notifyEmail: e.target.checked }))} />}
                                    label='Receber por Email'
                                />
                                <FormControlLabel
                                    control={<Switch checked={prefs.notifyExternal} onChange={e => setPrefs(p => ({ ...p, notifyExternal: e.target.checked }))} />}
                                    label='Telegram / WhatsApp / Webhook'
                                />
                            </Stack>

                            <Box>
                                <Button
                                    variant='contained'
                                    startIcon={saving ? <CircularProgress size={18} color='inherit' /> : <Save />}
                                    onClick={handleSavePrefs}
                                    disabled={saving}
                                    sx={{ backgroundColor: '#ff9b26', color: '#0b1b36', fontWeight: 800, textTransform: 'none', px: 3 }}
                                >
                                    Salvar Preferências
                                </Button>
                            </Box>
                        </Stack>
                    </Box>

                    {/* Devices -> Automatic Location mapping */}
                    {devices.length > 0 && (
                        <Box className='np-card'>
                            <Typography variant='h6' sx={{ fontWeight: 800, color: '#ffba52', mb: 0.5 }}>
                                📺 Meus Dispositivos (Locais Automáticos)
                            </Typography>
                            <Typography variant='body2' sx={{ color: '#9ab6d6', mb: 2 }}>
                                Dê um nome amigável para cada TV, celular ou navegador (ex: “TV da Sala”, “TV do Quarto”). Assim, toda vez que assistir ali, o local já entra automaticamente no diário!
                            </Typography>
                            <Stack spacing={1.5}>
                                {devices.map(dev => (
                                    <Stack key={dev.deviceId} direction={{ xs: 'column', sm: 'row' }} spacing={1.2} alignItems={{ sm: 'center' }}>
                                        <Box sx={{ minWidth: 190 }}>
                                            <Typography variant='body2' sx={{ fontWeight: 700, color: '#fff' }}>
                                                {dev.defaultDeviceName || dev.clientName || dev.deviceId}
                                            </Typography>
                                            <Typography variant='caption' sx={{ color: '#7f9ec2' }}>
                                                {dev.clientName || 'Dispositivo NitroPlay'}
                                            </Typography>
                                        </Box>
                                        <TextField
                                            size='small'
                                            fullWidth
                                            label='Local automático'
                                            placeholder='Ex: TV da Sala'
                                            value={deviceNames[dev.deviceId] || ''}
                                            onChange={e => setDeviceNames(prev => ({ ...prev, [dev.deviceId]: e.target.value }))}
                                        />
                                        <Button
                                            size='small'
                                            variant='outlined'
                                            onClick={() => handleRenameDevice(dev.deviceId)}
                                            sx={{ borderColor: '#3c99d4', color: '#8fd3ff', textTransform: 'none', whiteSpace: 'nowrap' }}
                                        >
                                            Salvar local
                                        </Button>
                                    </Stack>
                                ))}
                            </Stack>
                        </Box>
                    )}

                    {/* Trakt Importer */}
                    <Box className='np-card'>
                        <Typography variant='h6' sx={{ fontWeight: 800, color: '#8fd3ff', mb: 0.5 }}>
                            📥 Importar Histórico do Trakt
                        </Typography>
                        <Typography variant='body2' sx={{ color: '#9ab6d6', mb: 2 }}>
                            Traga todo o seu histórico de filmes/séries assistidos, notas e Watchlist do Trakt direto para o seu Diário NitroPlay!
                        </Typography>

                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
                            <TextField
                                size='small'
                                fullWidth
                                label='Usuário público do Trakt'
                                placeholder='Ex: itrio'
                                value={traktUser}
                                onChange={e => setTraktUser(e.target.value)}
                            />
                            <Button
                                variant='contained'
                                onClick={handleImportByUsername}
                                disabled={importing || !traktUser.trim()}
                                sx={{ backgroundColor: '#3c99d4', color: '#0b1b36', fontWeight: 800, textTransform: 'none', whiteSpace: 'nowrap', px: 3 }}
                            >
                                {importing ? <CircularProgress size={18} color='inherit' /> : 'Importar Perfil'}
                            </Button>
                        </Stack>

                        <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.1)' }}>OU</Divider>

                        <Box>
                            <Typography variant='caption' sx={{ color: '#9ab6d6', display: 'block', mb: 1 }}>
                                Envie um arquivo JSON exportado do Trakt (<code>watched.json</code>, <code>ratings.json</code> ou <code>watchlist.json</code>):
                            </Typography>
                            <Button
                                variant='outlined'
                                component='label'
                                startIcon={<CloudUpload />}
                                disabled={importing}
                                sx={{ borderColor: '#ff9b26', color: '#ffba52', textTransform: 'none', fontWeight: 700 }}
                            >
                                Selecionar arquivo JSON do Trakt
                                <input type='file' accept='.json,application/json' hidden onChange={handleImportFile} />
                            </Button>
                        </Box>

                        {importResult && (
                            <Alert severity={importResult.warnings.length > 0 && importResult.sessionsImported === 0 ? 'warning' : 'success'} sx={{ mt: 2 }}>
                                <strong>Importação concluída:</strong> {importResult.sessionsImported} assistido(s), {importResult.ratingsImported} avaliação(ões), {importResult.watchlistImported} na Watchlist, {importResult.skippedDuplicates} duplicado(s) ignorado(s).
                                {importResult.warnings.length > 0 && (
                                    <Box sx={{ mt: 0.8 }}>
                                        {importResult.warnings.map((w, idx) => (
                                            <Typography key={idx} variant='caption' sx={{ display: 'block' }}>
                                                • {w}
                                            </Typography>
                                        ))}
                                    </Box>
                                )}
                            </Alert>
                        )}
                    </Box>
                </Stack>
            )}
        </NitroPlayShell>
    );
};

export default SettingsPage;
