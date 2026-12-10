import { useRef } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowLeft, BarChart3, Camera, ChevronRight, History, Settings, Trash2 } from 'lucide-react';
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

  const links = [
    { href: '/stats', icon: BarChart3, title: 'Listening stats', body: 'Your top albums and library totals' },
    { href: '/recents', icon: History, title: 'Recents', body: 'Played tracks and albums history' },
    { href: '/settings', icon: Settings, title: 'Settings', body: 'Theme, quality, AI Radio, and cache' },
  ];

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
            Profile
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 pt-8 lg:px-8">
        <div className="rounded-[8px] border border-rule bg-card p-5">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <Avatar className="h-20 w-20 rounded-[4px] border border-rule">
                {profileAvatar && <AvatarImage src={profileAvatar} alt={displayName} className="object-cover" />}
                <AvatarFallback className="rounded-[4px] bg-muted font-display text-4xl font-semibold text-foreground">
                  {initial}
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute -bottom-2 -right-2 flex h-11 w-11 items-center justify-center rounded-[4px] border border-rule bg-foreground text-background"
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

            <div className="min-w-0">
              <h2 className="truncate font-display text-4xl font-semibold uppercase leading-none tracking-[0.02em] text-foreground">
                {displayName}
              </h2>
              <p className="board-label mt-2 truncate">Navidrome</p>
              <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">music.prashantshirke.me</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2 border-t border-rule pt-4">
            <Button
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-11 font-mono text-xs uppercase tracking-[0.1em]"
            >
              <Camera size={14} aria-hidden="true" />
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
                className="min-h-11 font-mono text-xs uppercase tracking-[0.1em]"
              >
                <Trash2 size={14} aria-hidden="true" />
                Remove
              </Button>
            )}
          </div>
        </div>

        <nav aria-label="Profile sections" className="border-t border-rule">
          {links.map(({ href, icon: Icon, title, body }) => (
            <Link
              key={href}
              href={href}
              className="hover-elevate flex min-h-14 items-center gap-4 border-b border-rule px-2 py-3"
            >
              <Icon size={20} className="shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium text-foreground">{title}</p>
                <p className="text-[13px] text-muted-foreground">{body}</p>
              </div>
              <ChevronRight size={18} className="shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
}
