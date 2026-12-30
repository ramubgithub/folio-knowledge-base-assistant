const apiBase = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '/api' : 'http://localhost:4000/api');
let token: string | null = localStorage.getItem('folio_token');

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export function setApiToken(nextToken: string | null) {
  token = nextToken;
  if (nextToken) localStorage.setItem('folio_token', nextToken);
  else localStorage.removeItem('folio_token');
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  const hadSession = Boolean(token);
  try {
    response = await fetch(`${apiBase}${path}`, { ...options, headers });
  } catch {
    throw new ApiError('Could not reach the API. Check that the server is running and try again.', 0, 'NETWORK_ERROR');
  }
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null) as { error?: { message?: string; code?: string } } | null;
  if (!response.ok) {
    if (response.status === 401 && hadSession) {
      setApiToken(null);
      window.dispatchEvent(new Event('folio:unauthorized'));
    }
    throw new ApiError(payload?.error?.message ?? 'The request could not be completed.', response.status, payload?.error?.code);
  }
  return payload as T;
}

export const jsonBody = (value: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(value) });
