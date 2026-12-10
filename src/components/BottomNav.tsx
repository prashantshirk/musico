import { Link, useLocation } from 'wouter';
import { PRIMARY_NAV } from './nav';
import { cn } from '../lib/utils';

export function BottomNav() {
  const [location] = useLocation();

  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-rule bg-background lg:hidden"
      style={{
        height: 'calc(4rem + env(safe-area-inset-bottom, 0px))',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <div className="mx-auto flex h-full max-w-xl items-stretch">
        {PRIMARY_NAV.map(tab => {
          const isActive = location.startsWith(tab.path);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.path}
              href={tab.path}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex flex-1 flex-col items-center justify-center gap-1.5 transition-colors',
                isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'absolute inset-x-5 top-0 h-[3px] transition-colors',
                  isActive ? 'bg-signal' : 'bg-transparent',
                )}
              />
              <Icon size={22} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
              <span className="font-mono text-[11px] font-medium uppercase leading-none tracking-[0.12em]">
                {tab.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
