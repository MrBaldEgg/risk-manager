import { apiRequest, clearToken, setToken } from './client';
import type {
  Token,
  UserCreate,
  UserLogin,
  UserResponse,
} from '../types/api';

export async function register(payload: UserCreate): Promise<UserResponse> {
  return apiRequest<UserResponse>('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function login(payload: UserLogin): Promise<Token> {
  const token = await apiRequest<Token>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setToken(token.access_token);
  return token;
}

export async function fetchMe(): Promise<UserResponse> {
  return apiRequest<UserResponse>('/api/v1/auth/me');
}

export async function logout(): Promise<void> {
  try {
    await apiRequest<void>('/api/v1/auth/logout', { method: 'POST' });
  } finally {
    clearToken();
  }
}