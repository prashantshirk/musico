import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, LogOut, Trash2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore, type StreamingQuality } from '../store/settingsStore';
import { clearApiCache, getCacheStats } from '../utils/storage';
import { cachedAudioCount, clearCachedAudio } from '../utils/audioCache';
import {
  allowBackground, applyWebUpdate, checkForUpdates, installApk, refreshNativeInfo, useUpdateStore,
} from '../services/appUpdate';
import { toast } from '../hooks/use-toast';
import { Button } from '../components/ui/button';
import { Switch } from '../components/ui/switch';
import { SectionHeading, Chip } from '../components/board';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from '../components/ui/alert-dialog';
import type { ThemeMode } from '../utils/theme';

function Row({ label, description, badge, control, children }: {
  label: string;
  description?: string;
  badge?: React.ReactNode;
  control?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="border-b border-rule py-4">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-[15px] font-medium text-foreground">{label}</p>
            {badge}
          </div>
          {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
        </div>
        {control && <div className="shrink-0">{control}</div>}
      </div>
      {children}
    </div>
  );
}

function formatBytes(bytes: number | null) {
  if (bytes === null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Settings() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const username = useAuthStore(s => s.username);
  const logout = useAuthStore(s => s.logout);

  const theme = useSettingsStore(s => s.theme);
  const streamingQuality = useSettingsStore(s => s.streamingQuality);
  const aiRadioEnabled = useSettingsStore(s => s.aiRadioEnabled);
  const albumAutoRadio = useSettingsStore(s => s.albumAutoRadio);
  const dataSaver = useSettingsStore(s => s.dataSaver);
  const sleepTimerEndAt = useSettingsStore(s => s.sleepTimerEndAt);
  const sleepOnTrackEnd = useSettingsStore(s => s.sleepOnTrackEnd);

  const setTheme = useSettingsStore(s => s.setTheme);
  const setStreamingQuality = useSettingsStore(s => s.setStreamingQuality);
  const setAiRadioEnabled = useSettingsStore(s => s.setAiRadioEnabled);
  const setAlbumAutoRadio = useSettingsStore(s => s.setAlbumAutoRadio);
  const setDataSaver = useSettingsStore(s => s.setDataSaver);
  const setSleepTimer = useSettingsStore(s => s.setSleepTimer);
  const setSleepOnTrackEnd = useSettingsStore(s => s.setSleepOnTrackEnd);
  const clearSleepTimer = useSettingsStore(s => s.clearSleepTimer);

  const [stats, setStats] = useState<{
    apiEntries: number;
    offlineSongs: number;
    usageBytes: number | null;
    quotaBytes: number | null;
  }>({ apiEntries: 0, offlineSongs: 0, usageBytes: null, quotaBytes: null });

  const refreshStats = () => {
    Promise.all([getCacheStats(), cachedAudioCount()]).then(([cache, offlineSongs]) => setStats({ ...cache, offlineSongs }));
  };

  useEffect(() => {
    refreshStats();
  }, []);

  const remainingMinutes = sleepTimerEndAt
    ? Math.max(1, Math.ceil((sleepTimerEndAt - Date.now()) / 60_000))
    : null;

  const handleClearApiCache = async () => {
    await clearApiCache();
    queryClient.clear();
    refreshStats();
    toast({ title: 'API cache cleared', description: 'Metadata will refresh from your server.' });
  };

  const handleClearOffline = async () => {
    await clearCachedAudio();
    refreshStats();
    toast({ title: 'Saved songs cleared' });
  };

  const { webReady, apkUrl, native } = useUpdateStore();
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    const refresh = () => { refreshNativeInfo().catch(() => {}); };
    refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  const handleUpdate = async () => {
    setIsUpdating(true);
    try {
      if (apkUrl) {
        toast({ title: 'Downloading update', description: 'Android will ask you to install it.' });
        await installApk(apkUrl);
      } else if (webReady) {
        applyWebUpdate();
      } else {
        const { downloading } = await checkForUpdates();
        const found = useUpdateStore.getState();
        if (!found.apkUrl && !found.webReady) {
          toast(downloading
            ? { title: 'Downloading update', description: 'Restart appears here when it is ready.' }
            : { title: 'Musico is up to date' });
        }
      }
    } catch {
      toast({ variant: 'destructive', title: 'Update failed', description: 'Check your connection and try again.' });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleLogout = () => {
    logout();
    queryClient.clear();
    setLocation('/login');
  };

  const triggerClass = 'w-[150px] font-mono text-[13px]';

  return (
    <div className="min-h-screen bg-background pb-40 animate-in fade-in duration-300 lg:pb-12">
      <header className="pt-safe sticky top-0 z-20 border-b border-rule bg-background">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-2 lg:px-8">
          <button
            type="button"
            onClick={() => window.history.length > 1 ? window.history.back() : setLocation('/home')}
            aria-label="Back"
            className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-foreground transition-colors hover:bg-accent"
          >
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          <h1 className="font-display text-[28px] font-semibold uppercase leading-none tracking-[0.02em] text-foreground">
            Settings
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 pt-8 lg:px-8">
        <section>
          <SectionHeading title="Appearance" />
          <Row
            label="Theme"
            description="Pitch dark or warm cream"
            control={
              <Select value={theme} onValueChange={(v) => setTheme(v as ThemeMode)}>
                <SelectTrigger className={triggerClass} aria-label="Theme">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dark">Pitch Dark</SelectItem>
                  <SelectItem value="light">Warm Cream</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            }
          />
        </section>

        <section>
          <SectionHeading title="Audio and streaming" />
          <Row
            label="Streaming quality"
            description={dataSaver ? 'Overridden by Data Saver (128 kbps)' : 'Bitrate requested from your server'}
            control={
              <Select
                value={streamingQuality}
                disabled={dataSaver}
                onValueChange={(v) => setStreamingQuality(v as StreamingQuality)}
              >
                <SelectTrigger className={triggerClass} aria-label="Streaming quality">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="128">128 kbps</SelectItem>
                  <SelectItem value="192">192 kbps</SelectItem>
                  <SelectItem value="320">320 kbps</SelectItem>
                  <SelectItem value="original">Original / Raw</SelectItem>
                </SelectContent>
              </Select>
            }
          />
          <Row
            label="Data saver"
            description="128 kbps streams and smaller cover art"
            control={<Switch checked={dataSaver} onCheckedChange={setDataSaver} aria-label="Data saver" />}
          />
        </section>

        <section>
          <SectionHeading title="Playback and AI Radio" />
          <Row
            label="AI Radio auto-queue"
            badge={<Chip>MuQ</Chip>}
            description="Queue similar tracks automatically when playing a single song"
            control={<Switch checked={aiRadioEnabled} onCheckedChange={setAiRadioEnabled} aria-label="AI Radio auto-queue" />}
          />
          <Row
            label="Continue after album or playlist"
            description="Add AI matches when an album or playlist reaches its last track"
            control={
              <Switch
                checked={albumAutoRadio && aiRadioEnabled}
                disabled={!aiRadioEnabled}
                onCheckedChange={setAlbumAutoRadio}
                aria-label="Continue after album or playlist"
              />
            }
          />
          <Row
            label="Sleep timer"
            description={
              sleepOnTrackEnd
                ? 'Pauses when the current track ends'
                : remainingMinutes
                  ? `Pausing in ~${remainingMinutes} min`
                  : 'Off'
            }
            control={
              (sleepTimerEndAt || sleepOnTrackEnd) ? (
                <Button variant="ghost" size="sm" onClick={clearSleepTimer} className="min-h-11 font-mono text-xs uppercase tracking-[0.1em]">
                  Turn off
                </Button>
              ) : undefined
            }
          >
            <div className="mt-2 flex flex-wrap gap-2">
              {[15, 30, 45, 60].map((mins) => (
                <Button
                  key={mins}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSleepTimer(mins);
                    toast({ title: 'Sleep timer set', description: `Pausing in ${mins} minutes.` });
                  }}
                  className="min-h-11 px-4 font-mono text-xs"
                >
                  {mins}m
                </Button>
              ))}
              <Button
                type="button"
                variant={sleepOnTrackEnd ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setSleepOnTrackEnd(!sleepOnTrackEnd);
                  if (!sleepOnTrackEnd) {
                    toast({ title: 'Sleep timer set', description: 'Pausing after this track.' });
                  }
                }}
                className="min-h-11 px-4 font-mono text-xs uppercase tracking-[0.1em]"
              >
                {sleepOnTrackEnd && <Check size={12} aria-hidden="true" />}
                End of track
              </Button>
            </div>
          </Row>
        </section>

        <section>
          <SectionHeading title="App" />
          <Row
            label="Updates"
            description={apkUrl ? 'A new Android app is available' : webReady ? 'A new version is ready' : 'Checked automatically'}
            control={
              <Button
                variant={apkUrl || webReady ? 'default' : 'outline'}
                size="sm"
                disabled={isUpdating}
                onClick={handleUpdate}
                className="min-h-11 font-mono text-xs uppercase tracking-[0.1em]"
              >
                {apkUrl ? 'Install' : webReady ? 'Restart' : 'Check now'}
              </Button>
            }
          />
          {native && !native.batteryUnrestricted && (
            <Row
              label="Background playback"
              description="Stop Android battery saving from closing Musico while music plays"
              control={
                <Button variant="outline" size="sm" onClick={() => { allowBackground().catch(() => {}); }} className="min-h-11 font-mono text-xs uppercase tracking-[0.1em]">
                  Allow
                </Button>
              }
            />
          )}
        </section>

        <section>
          <SectionHeading title="Storage and cache" />
          <Row label="Local device cache" description="Stored in this browser">
            <dl className="mt-2 grid grid-cols-3 divide-x divide-rule border-y border-rule">
              {[
                ['Metadata', String(stats.apiEntries)],
                ['Songs', String(stats.offlineSongs)],
                ['Used', formatBytes(stats.usageBytes)],
              ].map(([label, value]) => (
                <div key={label} className="px-2 py-2.5 text-center first:pl-0 last:pr-0">
                  <dt className="board-label">{label}</dt>
                  <dd className="mt-1 font-mono text-sm tabular-nums text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={handleClearApiCache} className="min-h-11 font-mono text-xs uppercase tracking-[0.1em]">
                <Trash2 size={14} aria-hidden="true" />
                Clear metadata cache
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" disabled={stats.offlineSongs === 0} className="min-h-11 font-mono text-xs uppercase tracking-[0.1em]">
                    Clear saved songs
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Clear saved songs?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This removes {stats.offlineSongs} songs saved for faster playback. They download again when you play them.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleClearOffline}>Clear</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </Row>
        </section>

        <section>
          <SectionHeading title="Account" />
          <Row
            label={username || 'Connected'}
            description="music.prashantshirke.me"
            control={
              <Button variant="destructive" size="sm" onClick={handleLogout} className="min-h-11 font-mono text-xs uppercase tracking-[0.1em]">
                <LogOut size={14} aria-hidden="true" />
                Sign out
              </Button>
            }
          />
        </section>
      </main>
    </div>
  );
}
