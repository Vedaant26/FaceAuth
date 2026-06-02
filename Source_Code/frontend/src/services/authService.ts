// Auth service for backend login, refresh, token storage, and runtime endpoint resolution.
export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  role: string;
  email: string;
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
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const apiUrl = getApiBaseUrl();
  if (!apiUrl) {
    throw new Error('Backend API endpoint is not configured. Set it in Settings or VITE_API_URL.');
  }

  const response = await fetch(`${apiUrl}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({ email, password })
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Login failed');
    throw new Error(errorText || 'Login failed');
  }

  const responseData = (await response.json()) as LoginResponse;
  const role = responseData.role?.toLowerCase() === 'admin' ? 'admin' : 'supervisor';
  const normalizedData: LoginResponse = {
    ...responseData,
    role,
  };
  storeTokens(normalizedData);
  return normalizedData;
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
}

export function getAccessToken(): string | null {
  return localStorage.getItem('access_token');
}

export function getUserRole(): 'admin' | 'supervisor' | null {
  const role = localStorage.getItem('user_role')?.toLowerCase();
  return role === 'admin' || role === 'supervisor' ? role : null;
}

export function getUserEmail(): string | null {
  return localStorage.getItem('user_email');
}
