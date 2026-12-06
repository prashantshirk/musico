import { useRef } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowLeft, BarChart3, Camera, History, Settings, Trash2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { toast } from '../hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Button } from '../components/ui/button';

function compressImage(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export default function Profile() {
  const [, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const username = useAuthStore(s => s.username);
  const profileAvatar = useSettingsStore(s => s.profileAvatar);
  const setProfileAvatar = useSettingsStore(s => s.setProfileAvatar);

  const displayName = username
    ? username.charAt(0).toUpperCase() + username.slice(1)
    : 'Listener';
  const initial = displayName.charAt(0).toUpperCase();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImage(file);
      setProfileAvatar(dataUrl);
      toast({ title: 'Profile photo updated', description: 'Saved locally on this device.' });
    } catch {
      toast({ variant: 'destructive', title: 'Could not update photo' });
    } finally {
      e.target.value = '';
    }
  };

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
          Profile
        </h1>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pt-8">
        <div className="flex flex-col items-center rounded-2xl border border-border bg-card p-6 text-center">
          <div className="relative">
            <Avatar className="h-24 w-24 border border-border">
              {profileAvatar && <AvatarImage src={profileAvatar} alt={displayName} className="object-cover" />}
              <AvatarFallback className="bg-primary/15 font-display text-4xl font-medium text-primary">
                {initial}
              </AvatarFallback>
            </Avatar>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Change profile photo"
              className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-primary text-primary-foreground shadow-md transition-transform active:scale-95"
            >
              <Camera size={16} aria-hidden="true" />
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <h2 className="mt-4 font-display text-3xl font-medium tracking-[-0.02em] text-foreground">
            {displayName}
          </h2>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            Navidrome · music.prashantshirke.me
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Button size="sm" onClick={() => fileInputRef.current?.click()}>
              <Camera size={14} className="mr-1.5" />
              {profileAvatar ? 'Change photo' : 'Upload photo'}
            </Button>
            {profileAvatar && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setProfileAvatar(null);
                  toast({ title: 'Profile photo removed' });
                }}
              >
                <Trash2 size={14} className="mr-1.5" />
                Remove
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-2.5">
          <Link
            href="/stats"
            className="flex items-center gap-3.5 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
          >
            <BarChart3 size={20} className="text-primary" />
            <div>
              <p className="text-sm font-medium text-foreground">Listening Stats</p>
              <p className="text-xs text-muted-foreground">Your top albums and library totals</p>
            </div>
          </Link>
          <Link
            href="/recents"
            className="flex items-center gap-3.5 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
          >
            <History size={20} className="text-primary" />
            <div>
              <p className="text-sm font-medium text-foreground">Recents</p>
              <p className="text-xs text-muted-foreground">Played tracks and albums history</p>
            </div>
          </Link>
          <Link
            href="/settings"
            className="flex items-center gap-3.5 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
          >
            <Settings size={20} className="text-primary" />
            <div>
              <p className="text-sm font-medium text-foreground">Settings</p>
              <p className="text-xs text-muted-foreground">Theme, quality, AI Radio, and cache</p>
            </div>
          </Link>
        </div>
      </main>
    </div>
  );
}
