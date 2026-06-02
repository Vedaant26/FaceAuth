# Integration Guide: Adding New Components to App.tsx

This guide explains how to integrate the newly created worker and admin screens into your existing React application.

## Step 1: Import All New Screens

Update `App.tsx` imports:

```typescript
import { WorkerProfileScreen } from './screens/WorkerProfileScreen';
import { AttendanceSummaryScreen } from './screens/AttendanceSummaryScreen';
import { DetailedAttendanceScreen } from './screens/DetailedAttendanceScreen';
import { MarkAttendanceScreen } from './screens/MarkAttendanceScreen';
import { AdminDashboardScreen } from './screens/AdminDashboardScreen';
import { AdminWorkerDirectoryScreen } from './screens/AdminWorkerDirectoryScreen';
```

## Step 2: Create Role-Based Navigation Sidebar

Create `src/components/Sidebar.tsx`:

```typescript
import React from 'react';
import './Sidebar.css';

interface SidebarProps {
  role: 'worker' | 'admin' | 'guest';
  currentScreen: string;
  onNavigate: (screen: string) => void;
  onLogout: () => void;
}

export function Sidebar({ role, currentScreen, onNavigate, onLogout }: SidebarProps) {
  if (role === 'guest') return null;

  const workerItems = [
    { id: 'worker-profile', label: '👤 Worker Profile', icon: 'profile' },
    { id: 'attendance-summary', label: '📋 Attendance Summary', icon: 'summary' },
    { id: 'attendance-detail', label: '📅 Detailed Attendance', icon: 'detail' },
    { id: 'mark-attendance', label: '📸 Mark Attendance', icon: 'mark' }
  ];

  const adminItems = [
    { id: 'admin-dashboard', label: '🏠 Control Panel', icon: 'dashboard' },
    { id: 'admin-workers', label: '👥 Worker Directory', icon: 'workers' },
    { id: 'admin-attendance', label: '📊 Attendance Review', icon: 'attendance' },
    { id: 'admin-approvals', label: '✅ Signup Approvals', icon: 'approvals' }
  ];

  const items = role === 'worker' ? workerItems : adminItems;

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>NHAI</h2>
        <span className="role-badge">{role.toUpperCase()}</span>
      </div>

      <nav className="sidebar-nav">
        {items.map(item => (
          <button
            key={item.id}
            className={`nav-item ${currentScreen === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <button className="logout-btn" onClick={onLogout}>
        🚪 Logout
      </button>
    </aside>
  );
}
```

## Step 3: Create Sidebar Styling

Create `src/components/Sidebar.css`:

```css
.sidebar {
  width: 250px;
  background: linear-gradient(135deg, #00296B 0%, #003F88 100%);
  color: white;
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding: 1rem 0;
  position: fixed;
  left: 0;
  top: 0;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
}

.sidebar-header {
  padding: 1.5rem 1rem;
  border-bottom: 2px solid rgba(255,255,255,0.2);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.sidebar-header h2 {
  margin: 0;
  font-size: 1.5rem;
  color: #FDC500;
}

.role-badge {
  background-color: #FDC500;
  color: #00296B;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 700;
}

.sidebar-nav {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1rem;
  overflow-y: auto;
}

.nav-item {
  padding: 1rem;
  background: transparent;
  color: white;
  border: none;
  border-left: 4px solid transparent;
  cursor: pointer;
  text-align: left;
  transition: all 0.2s ease;
  border-radius: 0.5rem;
}

.nav-item:hover {
  background-color: rgba(255,255,255,0.1);
  border-left-color: #FDC500;
}

.nav-item.active {
  background-color: rgba(253, 197, 0, 0.2);
  border-left-color: #FDC500;
  font-weight: 600;
}

.logout-btn {
  margin: 1rem;
  padding: 0.75rem 1rem;
  background-color: #D32F2F;
  color: white;
  border: none;
  border-radius: 0.5rem;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.2s ease;
}

.logout-btn:hover {
  background-color: #b71c1c;
}

@media (max-width: 768px) {
  .sidebar {
    width: 100%;
    height: auto;
    position: static;
    flex-direction: row;
    padding: 1rem;
  }

  .sidebar-header {
    flex: 1;
    border-bottom: none;
    border-right: 2px solid rgba(255,255,255,0.2);
    padding-right: 2rem;
  }

  .sidebar-nav {
    flex-direction: row;
    gap: 0.5rem;
    padding: 0;
  }

  .nav-item {
    padding: 0.5rem 1rem;
    border-left: none;
    border-bottom: 3px solid transparent;
  }

  .nav-item.active {
    border-left: none;
    border-bottom-color: #FDC500;
  }

  .logout-btn {
    margin: 0;
  }
}
```

## Step 4: Update App.tsx Main Component

```typescript
import { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Sidebar } from './components/Sidebar';
import { LoginScreen } from './screens/LoginScreen';

// Worker screens
import { WorkerProfileScreen } from './screens/WorkerProfileScreen';
import { AttendanceSummaryScreen } from './screens/AttendanceSummaryScreen';
import { DetailedAttendanceScreen } from './screens/DetailedAttendanceScreen';
import { MarkAttendanceScreen } from './screens/MarkAttendanceScreen';

// Admin screens
import { AdminDashboardScreen } from './screens/AdminDashboardScreen';
import { AdminWorkerDirectoryScreen } from './screens/AdminWorkerDirectoryScreen';

import { logout, getUserRole } from './services/authService';
import './App.css';

function App() {
  const [role, setRole] = useState<'guest' | 'admin' | 'worker'>(() => {
    const existingRole = getUserRole();
    return existingRole as any || 'guest';
  });
  const [currentScreen, setCurrentScreen] = useState<string>('dashboard');

  const handleLogin = (selectedRole: 'admin' | 'worker') => {
    setRole(selectedRole);
    setCurrentScreen('dashboard');
  };

  const handleLogout = () => {
    logout();
    setRole('guest');
    setCurrentScreen('login');
  };

  const handleNavigation = (screenId: string) => {
    setCurrentScreen(screenId);
  };

  const renderScreen = () => {
    if (role === 'guest') {
      return <LoginScreen onLoginSuccess={handleLogin} />;
    }

    // Map screen IDs to components
    const screenMap = {
      // Worker screens
      'worker-profile': <WorkerProfileScreen />,
      'attendance-summary': <AttendanceSummaryScreen />,
      'attendance-detail': <DetailedAttendanceScreen />,
      'mark-attendance': <MarkAttendanceScreen />,
      
      // Admin screens
      'admin-dashboard': <AdminDashboardScreen />,
      'admin-workers': <AdminWorkerDirectoryScreen />,
      
      // Default
      'dashboard': role === 'worker' ? <WorkerProfileScreen /> : <AdminDashboardScreen />
    };

    return screenMap[currentScreen as keyof typeof screenMap] || screenMap['dashboard'];
  };

  return (
    <div className="app">
      {role !== 'guest' && (
        <Sidebar
          role={role}
          currentScreen={currentScreen}
          onNavigate={handleNavigation}
          onLogout={handleLogout}
        />
      )}
      <main className={role !== 'guest' ? 'app-main' : ''}>
        {renderScreen()}
      </main>
    </div>
  );
}

export default App;
```

## Step 5: Update App.css

```css
.app {
  display: flex;
  min-height: 100vh;
  background-color: #F5F5F5;
}

.app-main {
  flex: 1;
  margin-left: 250px;
  overflow-y: auto;
}

@media (max-width: 768px) {
  .app {
    flex-direction: column;
  }

  .app-main {
    margin-left: 0;
  }
}
```

## Step 6: Update authService.ts

Add admin login support:

```typescript
export async function adminLogin(username: string, password: string): Promise<LoginResponse> {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/auth/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });

  if (!response.ok) {
    throw new Error('Invalid credentials');
  }

  const data: LoginResponse = await response.json();
  storeTokens(data);
  return data;
}
```

## Step 7: Update LoginScreen.tsx

Add admin login option:

```typescript
const [mode, setMode] = useState<'worker' | 'admin'>('worker');

// Add button to toggle between worker and admin login
// Call adminLogin() for admin mode
```

---

## File Checklist

After these changes, verify you have:

- [x] `global.css` imported in App.tsx or main.tsx
- [x] `theme.ts` created
- [x] All worker screens created
- [x] All admin screens created
- [x] `Sidebar.tsx` and `Sidebar.css` created
- [x] Backend running on http://localhost:4001
- [x] `.env` file configured with backend URL

---

## Testing Checklist

1. **Seed admin account:**
   ```bash
   curl -X POST http://localhost:4001/api/auth/admin/init \
     -H "Content-Type: application/json" \
     -d '{"adminPassword":"Admin@NHAI123"}'
   ```

2. **Test admin login** with username: `admin`, password: `Admin@NHAI123`

3. **Test worker login** with existing worker credentials

4. **Verify navigation** between all 4 sections for each role

5. **Check responsive design** on mobile/tablet/desktop

---

**Ready to integrate!** Follow these steps to have a fully functional Face Authentication app with the new NHAI branding and role-based UI.
