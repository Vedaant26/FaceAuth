// Simple auth service to handle login/refresh and token storage
import axios from 'axios';

const API_URL = (import.meta as any).env?.VITE_API_URL || '';

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  role: string;
  email: string;
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const res = await axios.post(`${API_URL}/auth/login`, { email, password });
  const data = res.data as LoginResponse;
  // Store tokens
  localStorage.setItem('access_token', data.accessToken);
  localStorage.setItem('refresh_token', data.refreshToken);
  localStorage.setItem('user_role', data.role);
  localStorage.setItem('user_email', data.email);
  return data;
}

export function logout() {
  const refreshToken = localStorage.getItem('refresh_token');
  if (refreshToken) {
    fetch(`${API_URL}/auth/logout`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken }) });
  }
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user_role');
  localStorage.removeItem('user_email');
}

export async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem('refresh_token');
  if (!refreshToken) return null;
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken }) });
    if (!res.ok) return null;
    const data = await res.json();
    localStorage.setItem('access_token', data.accessToken);
    return data.accessToken;
  } catch (e) {
    console.error('Refresh failed', e);
    return null;
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem('access_token');
}
