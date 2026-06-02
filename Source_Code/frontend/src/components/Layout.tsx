import React, { useEffect, useState } from 'react';
import { syncService } from '../services/syncService';

interface LayoutProps {
  children: React.ReactNode;
  role: 'guest' | 'admin' | 'supervisor' | 'worker';
  onLogout: () => void;
  onNavigate?: (screen: string) => void;
  activeScreen?: string;
}

const menuItemsByRole: Record<'admin' | 'supervisor' | 'worker', Array<{ key: string; label: string }>> = {
  admin: [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'add_worker', label: 'Enroll' },
    { key: 'worker_directory', label: 'Directory' },
    { key: 'admin_review', label: 'Review' },
    { key: 'worker_approval', label: 'Approvals' },
    { key: 'sync_center', label: 'Sync' },
    { key: 'settings', label: 'Settings' }
  ],
  supervisor: [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'attendance_scanner', label: 'Scanner' },
    { key: 'worker_directory', label: 'Directory' },
    { key: 'settings', label: 'Settings' }
  ],
  worker: [
    { key: 'dashboard', label: 'My Attendance' },
    { key: 'settings', label: 'Settings' }
  ]
};

export const Layout: React.FC<LayoutProps> = ({
  children,
  role,
  onLogout,
  onNavigate,
  activeScreen
}) => {
  const [isOnline, setIsOnline] = useState(syncService.isDeviceOnline());

  useEffect(() => {
    const handleSyncUpdate = () => {
      setIsOnline(syncService.isDeviceOnline());
    };

    const unsubscribe = syncService.subscribe(handleSyncUpdate);
    return () => unsubscribe();
  }, []);

  const triggerSyncNow = async () => {
    await syncService.syncNow();
  };

  const navItems = role !== 'guest' ? menuItemsByRole[role] : [];

  return (
    <div className="min-h-screen flex flex-col bg-background select-none">
      <header className="bg-primary text-white fixed top-0 w-full z-50 border-b border-white/10 shadow-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-6">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => onNavigate && onNavigate('dashboard')}>
            <span className="material-symbols-outlined text-3xl">security</span>
            <div>
              <h1 className="text-xl font-black tracking-tight">NHAI FaceAuth</h1>
              <p className="text-[11px] uppercase tracking-[0.3em] text-white/70">Access Control · Attendance · Sync</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {role !== 'guest' && (
              <button
                onClick={triggerSyncNow}
                className="rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-semibold transition hover:bg-white/15"
              >
                <span className="material-symbols-outlined align-middle">sync</span>
                <span className="ml-2 hidden sm:inline">Sync Now</span>
              </button>
            )}
            <button
              onClick={onLogout}
              className="rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-semibold transition hover:bg-white/15"
            >
              Logout
            </button>
          </div>
        </div>

        {navItems.length > 0 && (
          <nav className="border-t border-white/10 bg-primary/95 py-2">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 md:px-6">
              {navItems.map(item => (
                <button
                  key={item.key}
                  onClick={() => onNavigate && onNavigate(item.key)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition ${
                    activeScreen === item.key ? 'bg-white text-primary' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-grow pt-28 pb-20 px-4 w-full max-w-6xl mx-auto"> {children} </main>

      <footer className="border-t border-outline-variant bg-surface-container py-3 px-4 text-xs text-on-surface-variant">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>{isOnline ? 'Backend sync enabled. All approved changes will be pushed automatically.' : 'Offline mode enabled. Local attendance and enrollment remain available.'}</p>
          <p className="font-mono uppercase tracking-[0.15em] text-[10px]">NHAI FaceAuth v3.0</p>
        </div>
      </footer>
    </div>
  );
};
