/// <reference types="vite-plugin-pwa/client" />
import { create } from 'zustand';
import { registerSW } from 'virtual:pwa-register';
import { usePlayerStore } from '../store/playerStore';

const RELEASE_API = 'https://api.github.com/repos/prashantshirk/musico/releases/latest';
const CHECK_INTERVAL_MS = 60 * 60 * 1000;
const STARTUP_WINDOW_MS = 8000;

interface NativeInfo {
  versionCode: number;
  batteryUnrestricted: boolean;
}

interface NativeControls {
  getAppInfo?: () => Promise<NativeInfo>;
  installUpdate?: (options: { url: string }) => Promise<void>;
  allowBackground?: () => Promise<void>;
}

interface UpdateState {
  webReady: boolean;
  apkUrl: string | null;
  native: NativeInfo | null;
}

export const useUpdateStore = create<UpdateState>()(() => ({
  webReady: false,
  apkUrl: null,
  native: null,
}));

function nativeControls(): NativeControls | undefined {
  const { Capacitor } = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { MediaControls?: NativeControls } };
  };
  return Capacitor?.isNativePlatform?.() ? Capacitor.Plugins?.MediaControls : undefined;
}

let registration: ServiceWorkerRegistration | undefined;
let lastCheckAt = 0;

const applyServiceWorker = registerSW({
  onRegisteredSW: (_url, registered) => { registration = registered; },
  onNeedRefresh: () => {
    useUpdateStore.setState({ webReady: true });
    if (performance.now() < STARTUP_WINDOW_MS) applyWebUpdateIfIdle();
  },
});

export function applyWebUpdate() {
  applyServiceWorker(true);
}

function applyWebUpdateIfIdle() {
  const { isPlaying, isLoading } = usePlayerStore.getState();
  if (useUpdateStore.getState().webReady && !isPlaying && !isLoading) applyWebUpdate();
}

export async function refreshNativeInfo() {
  const native = await nativeControls()?.getAppInfo?.() ?? null;
  useUpdateStore.setState({ native });
  return native;
}

async function checkApk() {
  if (!nativeControls()) return;
  const installed = (await refreshNativeInfo())?.versionCode ?? 0;
  const response = await fetch(RELEASE_API);
  if (response.status === 404) return;
  if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
  const release = await response.json() as { tag_name: string; assets: { name: string; browser_download_url: string }[] };
  const latest = Number(release.tag_name.replace('android-', ''));
  const apk = release.assets.find(asset => asset.name === 'Musico.apk');
  useUpdateStore.setState({ apkUrl: apk && latest > installed ? apk.browser_download_url : null });
}

export async function checkForUpdates() {
  lastCheckAt = Date.now();
  await Promise.all([registration?.update(), checkApk()]);
  return { downloading: Boolean(registration?.installing) };
}

export async function installApk(url: string) {
  const controls = nativeControls();
  if (controls?.installUpdate) await controls.installUpdate({ url });
  else window.open(url, '_blank');
}

export async function allowBackground() {
  await nativeControls()?.allowBackground?.();
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    applyWebUpdateIfIdle();
  } else if (Date.now() - lastCheckAt > CHECK_INTERVAL_MS) {
    checkForUpdates().catch(() => {});
  }
});
window.addEventListener('load', () => { checkForUpdates().catch(() => {}); });
