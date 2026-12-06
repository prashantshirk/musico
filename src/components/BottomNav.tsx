import { Link, useLocation } from 'wouter';
import { Home, Search, Library } from 'lucide-react';

export function BottomNav() {
  const [location] = useLocation();

  const tabs = [
    { name: 'Home', path: '/home', icon: Home },
    { name: 'Search', path: '/search', icon: Search },
    { name: 'Your Library', path: '/library', icon: Library },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur-xl"
      style={{
        height: 'calc(4rem + env(safe-area-inset-bottom, 0px))',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <div className="mx-auto flex h-full max-w-xl items-center justify-around px-2">
        {tabs.map(tab => {
          const isActive = location.startsWith(tab.path);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.path}
              href={tab.path}
              className="h-full flex-1"
              aria-current={isActive ? 'page' : undefined}
            >
              <div className={`flex h-full flex-col items-center justify-center gap-1 transition-opacity active:opacity-50 ${isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                <Icon size={22} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
                <span className="text-[10px] font-medium leading-none tracking-wide">{tab.name}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
