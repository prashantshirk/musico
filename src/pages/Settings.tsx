import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Check, HardDrive, LogOut, Moon, Radio,
  Sliders, Sparkles, Sun, Timer, Trash2, Wifi,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore, type StreamingQuality } from '../store/settingsStore';
import { clearApiCache, clearOfflineSongs, getCacheStats } from '../utils/storage';
import { toast } from '../hooks/use-toast';
import { Button } from '../components/ui/button';
import { Switch } from '../components/ui/switch';
import { Separator } from '../components/ui/separator';
import { Badge } from '../components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from '../components/ui/alert-dialog';
import type { ThemeMode } from '../utils/theme';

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
    getCacheStats().then(setStats);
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
    await clearOfflineSongs();
    refreshStats();
    toast({ title: 'Offline downloads cleared' });
  };

  const handleLogout = () => {
    logout();
    queryClient.clear();
    setLocation('/login');
  };

  const SectionLabel = ({ children }: { children: React.ReactNode }) => (
    <div className="mb-3 flex items-center gap-3 px-1">
      <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        {children}
      </h2>
      <div className="h-px flex-1 bg-border" aria-hidden="true" />
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-36 animate-in fade-in duration-300">
      <header className="pt-safe sticky top-0 z-20 flex items-center gap-2 border-b border-border bg-background/95 px-2 py-2.5 backdrop-blur-xl">
        <button
          type="button"
          onClick={() => window.history.length > 1 ? window.history.back() : setLocation('/home')}
          aria-label="Back"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent"
        >
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
          Settings
        </h1>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-7 px-4 pt-6">
        <section>
          <SectionLabel>Appearance</SectionLabel>
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground">
                  {theme === 'light' ? <Sun size={18} /> : <Moon size={18} />}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Theme</p>
                  <p className="text-xs text-muted-foreground">
                    Pitch dark OLED or warm editorial cream
                  </p>
                </div>
              </div>
              <Select value={theme} onValueChange={(v) => setTheme(v as ThemeMode)}>
                <SelectTrigger className="w-[140px] bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dark">Pitch Dark</SelectItem>
                  <SelectItem value="light">Warm Cream</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>

        <section>
          <SectionLabel>Audio & Streaming</SectionLabel>
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground">
                  <Sliders size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Streaming quality</p>
                  <p className="text-xs text-muted-foreground">
                    {dataSaver ? 'Overridden by Data Saver (128 kbps)' : 'Bitrate requested from Navidrome'}
                  </p>
                </div>
              </div>
              <Select
                value={streamingQuality}
                disabled={dataSaver}
                onValueChange={(v) => setStreamingQuality(v as StreamingQuality)}
              >
                <SelectTrigger className="w-[140px] bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="128">128 kbps</SelectItem>
                  <SelectItem value="192">192 kbps</SelectItem>
                  <SelectItem value="320">320 kbps</SelectItem>
                  <SelectItem value="original">Original / Raw</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Separator className="my-4" />

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground">
                  <Wifi size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Data saver</p>
                  <p className="text-xs text-muted-foreground">
                    128 kbps streams and smaller cover art
                  </p>
                </div>
              </div>
              <Switch checked={dataSaver} onCheckedChange={setDataSaver} />
            </div>
          </div>
        </section>

        <section>
          <SectionLabel>Playback & AI Radio</SectionLabel>
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Radio size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-foreground">AI Radio auto-queue</p>
                    <Badge variant="secondary" className="font-mono text-[10px] uppercase">MuQ</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Queue similar tracks automatically when playing a single song
                  </p>
                </div>
              </div>
              <Switch checked={aiRadioEnabled} onCheckedChange={setAiRadioEnabled} />
            </div>

            <Separator className="my-4" />

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground">
                  <Sparkles size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Continue after album or playlist</p>
                  <p className="text-xs text-muted-foreground">
                    Add AI matches when an album or playlist reaches its last track
                  </p>
                </div>
              </div>
              <Switch
                checked={albumAutoRadio && aiRadioEnabled}
                disabled={!aiRadioEnabled}
                onCheckedChange={setAlbumAutoRadio}
              />
            </div>

            <Separator className="my-4" />

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground">
                    <Timer size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">Sleep timer</p>
                    <p className="text-xs text-muted-foreground">
                      {sleepOnTrackEnd
                        ? 'Pauses when the current track ends'
                        : remainingMinutes
                          ? `Pausing in ~${remainingMinutes} min`
                          : 'Off'}
                    </p>
                  </div>
                </div>
                {(sleepTimerEndAt || sleepOnTrackEnd) && (
                  <Button variant="ghost" size="sm" onClick={clearSleepTimer}>
                    Turn off
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pl-12">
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
                    className="h-8 rounded-full px-3 font-mono text-xs"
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
                  className="h-8 rounded-full px-3 text-xs"
                >
                  {sleepOnTrackEnd && <Check size={12} className="mr-1" />}
                  End of track
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section>
          <SectionLabel>Storage & Cache</SectionLabel>
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground">
                  <HardDrive size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Local device cache</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {stats.apiEntries} metadata entries · {stats.offlineSongs} offline tracks · {formatBytes(stats.usageBytes)} used
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5 pl-12">
              <Button variant="outline" size="sm" onClick={handleClearApiCache}>
                <Trash2 size={14} className="mr-1.5" />
                Clear metadata cache
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" disabled={stats.offlineSongs === 0}>
                    Clear offline tracks
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Clear offline tracks?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This removes all {stats.offlineSongs} downloaded songs from local browser storage.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleClearOffline}>Clear</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </section>

        <section>
          <SectionLabel>Account</SectionLabel>
          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
            <div>
              <p className="text-sm font-medium text-foreground">{username || 'Connected'}</p>
              <p className="font-mono text-xs text-muted-foreground">music.prashantshirke.me</p>
            </div>
            <Button variant="destructive" size="sm" onClick={handleLogout}>
              <LogOut size={14} className="mr-1.5" />
              Sign out
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
