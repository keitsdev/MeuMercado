import { AlertItem, Announcement, Product, StoreSession } from './types';

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');

export interface AppSnapshot {
  session: StoreSession;
  products: Product[];
  alerts: AlertItem[];
  announcements: Announcement[];
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error(`Não foi possível ligar à API (${API_BASE_URL}). Confirme se o backend está activo e se EXPO_PUBLIC_API_URL aponta para um endereço acessível.`);
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Erro de comunicação com a API (${response.status}).`);
  }
  return payload as T;
}

export async function authenticate(
  mode: 'register' | 'login',
  values: { email: string; password: string; marketName?: string; neighborhood?: string; managerName?: string },
): Promise<AppSnapshot> {
  return request<AppSnapshot>(`/auth/${mode}`, {
    method: 'POST',
    body: JSON.stringify(values),
  });
}

export function loadSnapshot(token: string): Promise<Omit<AppSnapshot, 'session'>> {
  return request<Omit<AppSnapshot, 'session'>>('/bootstrap', {}, token);
}

export function saveProduct(token: string, product: Product): Promise<{ product: Product }> {
  return request('/products', { method: 'POST', body: JSON.stringify(product) }, token);
}

export function deleteProduct(token: string, id: string): Promise<void> {
  return request(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' }, token);
}

export function adjustStock(token: string, productId: string, delta: number): Promise<{ product: Product }> {
  return request(`/products/${encodeURIComponent(productId)}/stock`, {
    method: 'POST',
    body: JSON.stringify({ delta }),
  }, token);
}

export function resolveAlert(token: string, id: string): Promise<void> {
  return request(`/alerts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ resolved: true }),
  }, token);
}

export function resolveAllAlerts(token: string): Promise<void> {
  return request('/alerts/resolve-all', { method: 'POST' }, token);
}

export function createAnnouncement(token: string, announcement: Announcement): Promise<{ announcement: Announcement }> {
  return request('/announcements', { method: 'POST', body: JSON.stringify(announcement) }, token);
}

export function toggleAnnouncementPin(token: string, id: string, pinned: boolean): Promise<void> {
  return request(`/announcements/${encodeURIComponent(id)}/pin`, {
    method: 'PATCH',
    body: JSON.stringify({ pinned }),
  }, token);
}

export function deleteAnnouncement(token: string, id: string): Promise<void> {
  return request(`/announcements/${encodeURIComponent(id)}`, { method: 'DELETE' }, token);
}

export function updateStoreProfile(token: string, session: StoreSession): Promise<{ session: StoreSession }> {
  return request('/profile', { method: 'PUT', body: JSON.stringify(session) }, token);
}
