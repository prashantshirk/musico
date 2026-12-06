export type ThemeMode = 'dark' | 'light' | 'system';

const THEME_STORAGE_KEY = 'musico-theme';

export function resolveTheme(theme: ThemeMode): 'dark' | 'light' {
  if (theme === 'system' && typeof window !== 'undefined') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return theme === 'light' ? 'light' : 'dark';
}

export function getInitialTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'dark';
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') {
    return savedTheme;
  }
  return 'dark';
}

export function applyTheme(theme: ThemeMode) {
  const resolved = resolveTheme(theme);
  document.documentElement.classList.toggle('dark', resolved === 'dark');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', resolved === 'dark' ? '#000000' : '#faf9f5');
  }
  localStorage.setItem(THEME_STORAGE_KEY, theme);
}
