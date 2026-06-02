// Auth service for backend login, refresh, token storage, and runtime endpoint resolution.
export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  role: string;
  email: string;
  workerId?: string | null;
  name?: string | null;
  siteId?: string | null;
}

function getApiBaseUrl(): string {
  return (
    localStorage.getItem('nhai_backend_endpoint') ||
    (import.meta as any).env?.VITE_API_URL ||
    ''
  );
}

function storeTokens(data: LoginResponse) {
  localStorage.setItem('access_token', data.accessToken);
  localStorage.setItem('refresh_token', data.refreshToken);
  localStorage.setItem('user_role', data.role);
  localStorage.setItem('user_email', data.email);
  if (data.workerId) localStorage.setItem('user_worker_id', data.workerId);
  else localStorage.removeItem('user_worker_id');
  if (data.name) localStorage.setItem('user_name', data.name);
  else localStorage.removeItem('user_name');
  if (data.siteId) localStorage.setItem('user_site', data.siteId);
  else localStorage.removeItem('user_site');
}

async function request(path: string, options: RequestInit = {}) {
  const apiUrl = getApiBaseUrl();
  if (!apiUrl) {
    throw new Error('Backend API endpoint is not configured. Set it in Settings or VITE_API_URL.');
  }

  const response = await fetch(`${apiUrl}${path}`, options);
  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Request failed');
    throw new Error(errorText || 'Request failed');
  }

  return response.json();
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const responseData = await request('/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({ email, password })
  }) as LoginResponse;

  const normalizedRole = responseData.role?.toLowerCase();
  const role = normalizedRole === 'admin' || normalizedRole === 'supervisor' || normalizedRole === 'worker'
    ? normalizedRole
    : 'supervisor';

  const normalizedData: LoginResponse = {
    ...responseData,
    role,
  };
  storeTokens(normalizedData);
  return normalizedData;
}

export async function signUp(payload: {
  email: string;
  password: string;
  name: string;
  workerId: string;
  siteId: string;
}): Promise<{ message: string }> {
  return await request('/auth/signup', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify(payload)
  });
}

export async function fetchPendingWorkerApprovals(): Promise<Array<{
  id: string;
  email: string;
  name: string;
  workerId: string;
  siteId: string;
  createdAt: string;
}>> {
  const response = await request('/auth/workers/pending', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${getAccessToken()}`
    }
  });
  return response.pendingWorkers || [];
}

export async function reviewWorkerApproval(userId: string, action: 'approve' | 'reject'): Promise<void> {
  await request('/auth/workers/approve', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${getAccessToken()}`
    },
    body: JSON.stringify({ userId, action })
  });
}

export async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem('refresh_token');
  if (!refreshToken) return null;

  const apiUrl = getApiBaseUrl();
  if (!apiUrl) return null;

  try {
    const response = await fetch(`${apiUrl}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ refreshToken })
    });

    if (!response.ok) return null;

    const data = await response.json();
    localStorage.setItem('access_token', data.accessToken);
    return data.accessToken;
  } catch (error) {
    console.error('Refresh failed', error);
    return null;
  }
}

export function logout() {
  const refreshToken = localStorage.getItem('refresh_token');
  const apiUrl = getApiBaseUrl();

  if (refreshToken && apiUrl) {
    fetch(`${apiUrl}/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ refreshToken })
    }).catch(() => {
      // ignore logout network errors
    });
  }

  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user_role');
  localStorage.removeItem('user_email');
  localStorage.removeItem('user_worker_id');
  localStorage.removeItem('user_name');
  localStorage.removeItem('user_site');
}

export function getAccessToken(): string | null {
  return localStorage.getItem('access_token');
}

export function getUserRole(): 'admin' | 'supervisor' | 'worker' | null {
  const role = localStorage.getItem('user_role')?.toLowerCase();
  return role === 'admin' || role === 'supervisor' || role === 'worker' ? role : null;
}

export function getUserEmail(): string | null {
  return localStorage.getItem('user_email');
}

export function getUserWorkerId(): string | null {
  return localStorage.getItem('user_worker_id');
}

export function getUserName(): string | null {
  return localStorage.getItem('user_name');
}

export function getUserSite(): string | null {
  return localStorage.getItem('user_site');
}
