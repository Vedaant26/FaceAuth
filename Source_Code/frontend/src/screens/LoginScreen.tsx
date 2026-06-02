import React, { useState, useEffect } from 'react';
import { Keypad } from '../components/Keypad';
import { dbService } from '../services/dbService';
import { syncService } from '../services/syncService';

interface LoginScreenProps {
  onLoginSuccess: (role: 'admin' | 'supervisor') => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [pin, setPin] = useState('');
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
    
    // Listen for sync updates to refresh stats
    const unsubscribe = syncService.subscribe(loadStats);
    return () => unsubscribe();
  }, []);

  const handlePinComplete = (enteredPin: string) => {
    // Hardcoded roles PIN:
    // Admin: 888888
    // Supervisor: 123456
    if (enteredPin === '888888') {
      setErrorMsg(null);
      onLoginSuccess('admin');
    } else if (enteredPin === '123456') {
      setErrorMsg(null);
      onLoginSuccess('supervisor');
    } else {
      setPin('');
      setErrorMsg('Invalid Secure Auth PIN. Please try again.');
      
      // Shake animation trigger
      const container = document.getElementById('pin-container');
      if (container) {
        container.classList.add('animate-bounce');
        setTimeout(() => container.classList.remove('animate-bounce'), 500);
      }
    }
  };

  return (
    <div className="flex-grow flex flex-col items-center justify-center py-8 max-w-sm mx-auto w-full">
      {/* Brand/Identity Header */}
      <div className="text-center mb-8">
        <div className="mb-4 inline-block bg-primary-fixed border border-primary/10 p-4 rounded-3xl shadow-sm">
          <span className="material-symbols-outlined text-primary text-5xl font-bold select-none">
            admin_panel_settings
          </span>
        </div>
        <h2 className="text-2xl font-black text-primary tracking-tight select-none uppercase">
          Worker Authentication
        </h2>
        <p className="text-xs text-on-surface-variant max-w-[280px] mx-auto mt-1 opacity-70">
          NHAI Hackathon 7.0 secure offline access control system.
        </p>
      </div>

      {/* Database Quick Stats */}
      <div className="w-full bg-surface-container-low border border-outline-variant p-3.5 rounded-2xl flex justify-around mb-6 text-center shadow-inner">
        <div>
          <p className="text-[10px] text-outline font-semibold tracking-wider uppercase">Enrolled Workers</p>
          <p className="text-lg font-extrabold text-primary">{stats.totalWorkers}</p>
        </div>
        <div className="border-r border-outline-variant my-1" />
        <div>
          <p className="text-[10px] text-outline font-semibold tracking-wider uppercase">Pending Sync</p>
          <p className={`text-lg font-extrabold ${stats.pendingSyncCount > 0 ? 'text-red-600' : 'text-secondary'}`}>
            {stats.pendingSyncCount}
          </p>
        </div>
      </div>

      {/* PIN Input Section */}
      <div className="w-full bg-white border border-outline-variant p-6 rounded-2xl shadow-md flex flex-col items-center gap-4">
        {errorMsg && (
          <div className="w-full text-center text-xs text-error font-semibold bg-error-container/20 border border-error/20 p-2.5 rounded-lg">
            {errorMsg}
          </div>
        )}
        
        <Keypad
          pin={pin}
          onPinChange={setPin}
          onComplete={handlePinComplete}
        />

        <div className="text-center mt-3 text-[10px] text-outline leading-tight font-medium">
          <p>ADMIN PIN: <span className="font-bold">888888</span> &bull; SUPERVISOR PIN: <span className="font-bold">123456</span></p>
        </div>
      </div>
    </div>
  );
};
