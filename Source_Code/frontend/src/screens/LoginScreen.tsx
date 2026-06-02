import React, { useState, useEffect } from 'react';
import { dbService } from '../services/dbService';
import { syncService } from '../services/syncService';
import { login } from '../services/authService';

interface LoginScreenProps {
  onLoginSuccess: (role: 'admin' | 'supervisor') => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('Admin123!');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [stats, setStats] = useState({ totalWorkers: 0, pendingSyncCount: 0 });

  useEffect(() => {
    const loadStats = async () => {
      try {
        await dbService.init();
        const workers = await dbService.getAllWorkers();
        const queue = await dbService.getSyncQueue();
        setStats({
          totalWorkers: workers.length,
          pendingSyncCount: queue.length
        });
      } catch (e) {
        console.error('Failed to load database stats for login screen:', e);
      }
    };

    loadStats();
    const unsubscribe = syncService.subscribe(loadStats);
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const result = await login(email.trim(), password);
      onLoginSuccess(result.role as 'admin' | 'supervisor');
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Login failed');
      setLoading(false);
    }
  };

  return (
    <div className="flex-grow flex flex-col items-center justify-center py-8 max-w-sm mx-auto w-full">
      <div className="text-center mb-8">
        <div className="mb-4 inline-block bg-primary-fixed border border-primary/10 p-4 rounded-3xl shadow-sm">
          <span className="material-symbols-outlined text-primary text-5xl font-bold select-none">
            admin_panel_settings
          </span>
        </div>
        <h2 className="text-2xl font-black text-primary tracking-tight select-none uppercase">
          Backend Authentication
        </h2>
        <p className="text-xs text-on-surface-variant max-w-[280px] mx-auto mt-1 opacity-70">
          Sign in with your backend account to authorize sync and audit actions.
        </p>
      </div>

      <div className="w-full bg-white border border-outline-variant p-6 rounded-2xl shadow-md flex flex-col gap-4">
        {errorMsg && (
          <div className="w-full text-center text-xs text-error font-semibold bg-error-container/20 border border-error/20 p-2.5 rounded-lg">
            {errorMsg}
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="w-full px-4 py-3 border border-outline-variant rounded-2xl text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full px-4 py-3 border border-outline-variant rounded-2xl text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-white py-3 rounded-2xl text-sm font-bold hover:brightness-110 active:scale-[0.98] transition disabled:opacity-50"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="text-[10px] text-on-surface-variant leading-relaxed">
          Connect to the backend server configured in Settings, then use your administrator or supervisor account.
        </div>
      </div>

      <div className="w-full bg-surface-container-low border border-outline-variant p-4 rounded-2xl text-xs text-on-surface-variant text-center mt-6">
        Default dev account: admin@example.com / Admin123!
      </div>

      <div className="w-full bg-surface-container-low border border-outline-variant p-4 rounded-2xl text-xs text-on-surface-variant text-center mt-4">
        Worker records: {stats.totalWorkers} enrolled · Pending sync: {stats.pendingSyncCount}
      </div>
    </div>
  );
};
