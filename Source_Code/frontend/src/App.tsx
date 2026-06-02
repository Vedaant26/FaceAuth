import { useState } from 'react';
import { Layout } from './components/Layout';
import { LoginScreen } from './screens/LoginScreen';
import { AdminDashboard } from './screens/AdminDashboard';
import { SupervisorDashboard } from './screens/SupervisorDashboard';
import { WorkerDashboard } from './screens/WorkerDashboard';
import { AddWorkerScreen } from './screens/AddWorkerScreen';
import { AttendanceScannerScreen } from './screens/AttendanceScannerScreen';
import { WorkerDirectoryScreen } from './screens/WorkerDirectoryScreen';
import { AdminReviewScreen } from './screens/AdminReviewScreen';
import { WorkerApprovalScreen } from './screens/WorkerApprovalScreen';
import { SyncCenterScreen } from './screens/SyncCenterScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { logout, getUserRole } from './services/authService';

function App() {
  const [role, setRole] = useState<'guest' | 'admin' | 'supervisor' | 'worker'>(() => {
    const existingRole = getUserRole();
    return existingRole || 'guest';
  });
  const [currentScreen, setCurrentScreen] = useState<string>('dashboard');

  const handleLogin = (selectedRole: 'admin' | 'supervisor' | 'worker') => {
    setRole(selectedRole);
    setCurrentScreen('dashboard');
  };

  const handleLogout = () => {
    logout();
    setRole('guest');
    setCurrentScreen('dashboard');
  };

  if (role === 'guest') {
    return (
      <Layout role="guest" onLogout={handleLogout}>
        <LoginScreen onLoginSuccess={handleLogin} />
      </Layout>
    );
  }

  const renderScreen = () => {
    if (role === 'admin') {
      switch (currentScreen) {
        case 'dashboard':
          return <AdminDashboard onNavigate={setCurrentScreen} />;
        case 'add_worker':
          return <AddWorkerScreen onBack={() => setCurrentScreen('dashboard')} />;
        case 'worker_directory':
          return <WorkerDirectoryScreen onBack={() => setCurrentScreen('dashboard')} />;
        case 'admin_review':
          return <AdminReviewScreen onBack={() => setCurrentScreen('dashboard')} />;
        case 'worker_approval':
          return <WorkerApprovalScreen onBack={() => setCurrentScreen('dashboard')} />;
        case 'sync_center':
          return <SyncCenterScreen onBack={() => setCurrentScreen('dashboard')} />;
        case 'settings':
          return <SettingsScreen onBack={() => setCurrentScreen('dashboard')} />;
        default:
          return <AdminDashboard onNavigate={setCurrentScreen} />;
      }
    }

    if (role === 'supervisor') {
      switch (currentScreen) {
        case 'dashboard':
          return <SupervisorDashboard onNavigate={setCurrentScreen} />;
        case 'attendance_scanner':
          return <AttendanceScannerScreen onBack={() => setCurrentScreen('dashboard')} />;
        case 'worker_directory':
          return <WorkerDirectoryScreen onBack={() => setCurrentScreen('dashboard')} />;
        case 'settings':
          return <SettingsScreen onBack={() => setCurrentScreen('dashboard')} />;
        default:
          return <SupervisorDashboard onNavigate={setCurrentScreen} />;
      }
    }

    if (role === 'worker') {
      switch (currentScreen) {
        case 'dashboard':
          return <WorkerDashboard onNavigate={setCurrentScreen} />;
        case 'settings':
          return <SettingsScreen onBack={() => setCurrentScreen('dashboard')} />;
        default:
          return <WorkerDashboard onNavigate={setCurrentScreen} />;
      }
    }

    return <AdminDashboard onNavigate={setCurrentScreen} />;
  };

  return (
    <Layout
      role={role}
      onLogout={handleLogout}
      onNavigate={setCurrentScreen}
      activeScreen={currentScreen}
    >
      {renderScreen()}
    </Layout>
  );
}

export default App;
