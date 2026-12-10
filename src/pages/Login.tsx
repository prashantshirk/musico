import { useState } from 'react';
import { useLocation } from 'wouter';
import { useAuthStore } from '../store/authStore';
import { ping } from '../api/user';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [, setLocation] = useLocation();
  const login = useAuthStore(state => state.login);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await ping(username, password);
      login(username, password, 'novatune-user');
      setLocation('/home');
    } catch (err: any) {
      setError(err.message || 'Failed to login');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm overflow-hidden rounded-[8px] border border-rule bg-card animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="border-b border-dashed border-rule px-6 pb-5 pt-6">
          <h1 className="font-display text-6xl font-semibold uppercase leading-none tracking-[0.04em] text-foreground">
            Musico
          </h1>
          <p className="board-label mt-3">Sign in to your music library</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div
              role="alert"
              className="rounded-[4px] border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          <div>
            <p className="board-label mb-1.5">Server</p>
            <p className="flex h-11 items-center rounded-[4px] border border-rule px-4 font-mono text-[13px] text-muted-foreground">
              music.prashantshirke.me
            </p>
          </div>

          <div>
            <label htmlFor="login-username" className="board-label mb-1.5 block">Username</label>
            <Input
              id="login-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="h-12 font-mono"
              required
            />
          </div>

          <div>
            <label htmlFor="login-password" className="board-label mb-1.5 block">Password</label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="h-12 font-mono"
              required
            />
          </div>

          <Button
            type="submit"
            variant="signal"
            disabled={isLoading}
            className="h-12 w-full rounded-[6px] font-mono text-sm uppercase tracking-[0.14em]"
          >
            {isLoading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-signal-foreground border-t-transparent" />
            ) : (
              'Sign in'
            )}
          </Button>
        </form>
      </div>
    </main>
  );
}
