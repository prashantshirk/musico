import { Home, Search, Library, ListOrdered, History, BarChart3, Settings } from 'lucide-react';

export const PRIMARY_NAV = [
  { name: 'Home', path: '/home', icon: Home },
  { name: 'Search', path: '/search', icon: Search },
  { name: 'Library', path: '/library', icon: Library },
  { name: 'Queue', path: '/queue', icon: ListOrdered },
];

export const SECONDARY_NAV = [
  { name: 'Recently played', path: '/recents', icon: History },
  { name: 'Listening stats', path: '/stats', icon: BarChart3 },
  { name: 'Settings', path: '/settings', icon: Settings },
];
