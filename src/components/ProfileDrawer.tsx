import { useLocation } from 'wouter';
import { BarChart3, ChevronRight, History, Settings } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from './ui/sheet';
import { Separator } from './ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';

interface ProfileDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProfileDrawer({ open, onOpenChange }: ProfileDrawerProps) {
  const [, setLocation] = useLocation();
  const username = useAuthStore(s => s.username);
  const profileAvatar = useSettingsStore(s => s.profileAvatar);

  const displayName = username
    ? username.charAt(0).toUpperCase() + username.slice(1)
    : 'Listener';
  const initial = displayName.charAt(0).toUpperCase();

  const navigate = (path: string) => {
    onOpenChange(false);
    setLocation(path);
  };

  const items = [
    {
      label: 'Listening Stats',
      hint: 'Top albums & library numbers',
      icon: BarChart3,
      path: '/stats',
    },
    {
      label: 'Recents',
      hint: 'Recently played tracks & albums',
      icon: History,
      path: '/recents',
    },
    {
      label: 'Settings',
      hint: 'Theme, audio quality, AI radio',
      icon: Settings,
      path: '/settings',
    },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[82vw] max-w-sm border-r border-border bg-background p-0">
        <SheetHeader className="sr-only">
          <SheetTitle>Account menu</SheetTitle>
        </SheetHeader>

        <div className="pt-safe flex h-full flex-col">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="flex w-full items-center gap-3.5 px-5 py-6 text-left transition-colors hover:bg-accent/50"
          >
            <Avatar className="h-14 w-14 border border-border">
              {profileAvatar && <AvatarImage src={profileAvatar} alt={displayName} className="object-cover" />}
              <AvatarFallback className="bg-primary/15 font-display text-2xl font-medium text-primary">
                {initial}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-2xl font-medium leading-tight tracking-[-0.02em] text-foreground">
                {displayName}
              </p>
              <span className="mt-0.5 inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground">
                View profile <ChevronRight size={13} aria-hidden="true" />
              </span>
            </div>
          </button>

          <Separator />

          <nav className="flex flex-col gap-1 p-3">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className="flex w-full items-center gap-3.5 rounded-xl px-3 py-3.5 text-left transition-colors hover:bg-accent active:bg-accent"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-card text-foreground">
                    <Icon size={19} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.hint}</p>
                  </div>
                  <ChevronRight size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
                </button>
              );
            })}
          </nav>
        </div>
      </SheetContent>
    </Sheet>
  );
}
