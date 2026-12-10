import { useLocation } from 'wouter';
import { BarChart3, ChevronRight, History, Settings } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from './ui/sheet';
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
      <SheetContent side="left" className="w-[82vw] max-w-sm border-r border-rule bg-card p-0">
        <SheetHeader className="sr-only">
          <SheetTitle>Account menu</SheetTitle>
        </SheetHeader>

        <div className="pt-safe flex h-full flex-col">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="hover-elevate flex min-h-14 w-full items-center gap-4 border-b border-rule px-5 py-6 text-left"
          >
            <Avatar className="h-14 w-14 rounded-[4px] border border-rule">
              {profileAvatar && <AvatarImage src={profileAvatar} alt={displayName} className="object-cover" />}
              <AvatarFallback className="rounded-[4px] bg-muted font-display text-2xl font-semibold text-foreground">
                {initial}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-3xl font-semibold uppercase leading-none tracking-[0.02em] text-foreground">
                {displayName}
              </p>
              <p className="board-label mt-2 flex items-center gap-1">
                View profile <ChevronRight size={12} aria-hidden="true" />
              </p>
              <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">music.prashantshirke.me</p>
            </div>
          </button>

          <nav className="flex flex-col">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className="hover-elevate active-elevate-2 flex min-h-14 w-full items-center gap-4 border-b border-rule/70 px-5 py-3 text-left"
                >
                  <Icon size={19} className="shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-medium text-foreground">{item.label}</p>
                    <p className="text-[13px] text-muted-foreground">{item.hint}</p>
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
