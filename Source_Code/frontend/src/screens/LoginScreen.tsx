import React, { useState, useEffect } from 'react';
import { dbService } from '../services/dbService';
import { syncService } from '../services/syncService';
import { login, signUp } from '../services/authService';

interface LoginScreenProps {
  onLoginSuccess: (role: 'admin' | 'supervisor' | 'worker') => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [workerId, setWorkerId] = useState('');
  const [siteId, setSiteId] = useState('REMOTE_ALPHA');
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('Admin123!');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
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
    setSuccessMsg(null);

    try {
      if (mode === 'login') {
        const result = await login(email.trim(), password);
        onLoginSuccess(result.role as 'admin' | 'supervisor' | 'worker');
      } else {
        const result = await signUp({
          name: name.trim(),
          workerId: workerId.trim(),
          siteId: siteId.trim(),
          email: email.trim(),
          password
        });
        setSuccessMsg(result.message || 'Signup request submitted.');
        setMode('login');
      }
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-grow flex flex-col items-center justify-center py-8 max-w-lg mx-auto w-full">
      <div className="text-center mb-8">
        <div className="mb-4 inline-flex items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-secondary p-5 shadow-xl shadow-primary/20">
          <span className="material-symbols-outlined text-5xl font-black text-white select-none">security</span>
        </div>
        <h2 className="text-3xl font-black text-primary tracking-tight uppercase">NHAI FaceAuth Portal</h2>
        <p className="text-sm text-on-surface-variant max-w-xl mx-auto mt-2 leading-relaxed">
          Sign in securely or request worker access. Admin approves accounts before workers can log in and view attendance data.
        </p>
      </div>

      <div className="w-full bg-white border border-outline-variant p-6 rounded-[28px] shadow-lg shadow-slate-200/40">
        <div className="flex gap-2 mb-6 rounded-full bg-surface-container-low p-1">
          {(['login', 'signup'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => {
                setMode(tab);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${mode === tab ? 'bg-primary text-white' : 'text-on-surface-variant hover:bg-surface-container-high'}`}
            >
              {tab === 'login' ? 'Login' : 'Worker Signup'}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-2xl border border-error/20 bg-error-container/20 p-3 text-xs font-semibold text-error">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="mb-4 rounded-2xl border border-secondary/20 bg-secondary-container/20 p-3 text-xs font-semibold text-secondary">
            {successMsg}
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Worker name"
                    className="w-full rounded-2xl border border-outline-variant px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Worker ID</label>
                  <input
                    type="text"
                    value={workerId}
                    onChange={e => setWorkerId(e.target.value)}
                    placeholder="WKR-00123"
                    className="w-full rounded-2xl border border-outline-variant px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Site ID</label>
                <input
                  type="text"
                  value={siteId}
                  onChange={e => setSiteId(e.target.value)}
                  placeholder="REMOTE_ALPHA"
                  className="w-full rounded-2xl border border-outline-variant px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  required
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder={mode === 'login' ? 'admin@example.com' : 'worker@example.com'}
              className="w-full rounded-2xl border border-outline-variant px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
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
              className="w-full rounded-2xl border border-outline-variant px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
          >
            {loading ? 'Processing…' : mode === 'login' ? 'Sign In' : 'Request Access'}
          </button>
        </form>
      </div>

      <div className="grid gap-3 mt-6 sm:grid-cols-2">
        <div className="rounded-3xl border border-outline-variant bg-gradient-to-br from-surface to-surface-variant p-5 text-xs text-on-surface-variant shadow-sm">
          <p className="font-bold uppercase tracking-widest text-secondary text-[10px]">Worker Access</p>
          <p className="mt-3 leading-relaxed">Sign up as a worker to request a site profile. Admin approval is required before your account becomes active.</p>
        </div>
        <div className="rounded-3xl border border-outline-variant bg-gradient-to-br from-surface to-surface-variant p-5 text-xs text-on-surface-variant shadow-sm">
          <p className="font-bold uppercase tracking-widest text-secondary text-[10px]">Supervisor / Admin</p>
          <p className="mt-3 leading-relaxed">Use a backend user account to approve workers, manage site data, and audit attendance records.</p>
        </div>
      </div>

      <div className="grid gap-3 mt-6 sm:grid-cols-2 text-xs text-on-surface-variant">
        <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4">
          Worker records: {stats.totalWorkers} enrolled
        </div>
        <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4">
          Pending sync queue: {stats.pendingSyncCount}
        </div>
      </div>
    </div>
  );
};
