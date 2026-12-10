import { useState, useEffect } from 'react';
import { Download, X, Share } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const isLoggedIn = useAuthStore(state => state.isLoggedIn);

  useEffect(() => {
    if (!isLoggedIn) return;

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || 
                         (window.navigator as any).standalone;
    
    if (isStandalone) {
      return;
    }

    const dismissed = localStorage.getItem('nt-install-dismissed');
    if (dismissed) {
      return;
    }

    const isMobileDevice = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    if (!isMobileDevice) {
      return;
    }

    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(isIOSDevice);

    if (isIOSDevice) {
      setIsVisible(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, [isLoggedIn]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    
    setIsVisible(false);
    
    await deferredPrompt.prompt();
    
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem('nt-install-dismissed', 'true');
  };

  if (!isVisible || !isLoggedIn) return null;

  return (
    <div className="fixed inset-x-4 bottom-[calc(9rem+env(safe-area-inset-bottom,0px))] z-30 animate-in slide-in-from-bottom-6 duration-500 lg:inset-x-auto lg:bottom-28 lg:right-8 lg:w-[26rem]">
      <div className="rounded-[8px] border border-rule bg-card p-3">
        <div className="flex items-start gap-3">
          <img
            src="/favicon.png"
            alt=""
            aria-hidden="true"
            className="h-10 w-10 shrink-0 rounded-[4px] border border-rule bg-muted object-contain p-1"
          />

          <div className="min-w-0 flex-1">
            <h3 className="font-display text-xl font-semibold uppercase leading-none tracking-[0.02em] text-foreground">
              Install Musico
            </h3>
            <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
              {isIOS
                ? "Tap Share (bottom browser menu) then select 'Add to Home Screen' for background playback."
                : "Install the web app to get locked screen controls and high quality playback."
              }
            </p>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:text-foreground active:text-foreground"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {!isIOS && deferredPrompt && (
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={handleDismiss}
              className="board-label flex min-h-11 items-center rounded-[4px] px-4 text-foreground transition-colors hover:bg-accent"
            >
              Maybe later
            </button>
            <button
              type="button"
              onClick={handleInstallClick}
              className="flex min-h-11 items-center gap-2 rounded-[6px] bg-signal px-4 font-mono text-[12px] font-medium uppercase tracking-[0.12em] text-signal-foreground transition-opacity active:opacity-80"
            >
              <Download size={16} aria-hidden="true" />
              Install
            </button>
          </div>
        )}

        {isIOS && (
          <div className="board-label mt-2 flex items-center gap-2 border-t border-rule pt-2.5">
            <Share size={16} aria-hidden="true" />
            <span>Tap Share &rarr; Add to Home Screen</span>
          </div>
        )}
      </div>
    </div>
  );
}
