import { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { getPlaylists } from '../api/playlists';
import { PRIMARY_NAV, SECONDARY_NAV } from './nav';
import type { Playlist } from '../types';
import { cn } from '../lib/utils';

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
}

function NavItem({ path, name, Icon, active }: { path: string; name: string; Icon: typeof PRIMARY_NAV[number]['icon']; active: boolean }) {
  return (
    <Link
      href={path}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex h-10 items-center gap-3 rounded-[4px] px-3 text-sm transition-colors',
        active ? 'bg-accent font-semibold text-foreground' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
      )}
    >
      <Icon size={18} strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
      <span className="flex-1">{name}</span>
      {active && <span aria-hidden className="h-2 w-2 bg-signal" />}
    </Link>
  );
}

export function DesktopSidebar() {
  const [location] = useLocation();
  const clock = useClock();
  const { data: playlists } = useQuery({ queryKey: ['playlists'], queryFn: getPlaylists });

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-rule bg-sidebar lg:flex" style={{ bottom: '5.5rem' }}>
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-rule px-5">
        <Link href="/home" className="font-display text-[26px] font-bold uppercase leading-none tracking-[0.06em] text-foreground">
          Musico
        </Link>
        <span className="font-mono text-xs tabular-nums text-muted-foreground" aria-label={`Local time ${clock}`}>{clock}</span>
      </div>

      <nav aria-label="Main" className="flex flex-col gap-0.5 p-3">
        {PRIMARY_NAV.map(item => (
          <NavItem key={item.path} path={item.path} name={item.name} Icon={item.icon} active={location.startsWith(item.path)} />
        ))}
      </nav>

      <nav aria-label="More" className="flex flex-col gap-0.5 border-t border-rule p-3">
        {SECONDARY_NAV.map(item => (
          <NavItem key={item.path} path={item.path} name={item.name} Icon={item.icon} active={location.startsWith(item.path)} />
        ))}
      </nav>

      <div className="flex min-h-0 flex-1 flex-col border-t border-rule">
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <span className="board-label">Playlists</span>
          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{playlists?.length ?? ''}</span>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          {(playlists as Playlist[] | undefined)?.map(pl => {
            const active = location === `/playlist/${pl.id}`;
            return (
              <li key={pl.id}>
                <Link
                  href={`/playlist/${pl.id}`}
                  className={cn(
                    'flex h-9 items-center justify-between gap-3 rounded-[4px] px-3 text-[13px] transition-colors',
                    active ? 'bg-accent text-foreground' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                  )}
                >
                  <span className="truncate">{pl.name}</span>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums">{pl.songCount}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
