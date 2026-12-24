const rawApiBase = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1').replace(/\/+$/, '');
export const API_BASE = rawApiBase.endsWith('/api/v1') ? rawApiBase : `${rawApiBase}/api/v1`;

function toFriendlyNetworkError(err: unknown): Error {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return new Error('The request timed out. The server may be waking up — please try again.');
  }
  if (err instanceof TypeError) {
    return new Error(
      'Unable to connect to the server right now. Please check your internet connection or try again in a few seconds.'
    );
  }
  return err instanceof Error
    ? err
    : new Error('Something went wrong. Please try again.');
}

function toFriendlyHttpMessage(status: number): string {
  switch (status) {
    case 401:
      return 'Your session has expired. Please sign in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource could not be found.';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    case 502:
    case 503:
    case 504:
      return 'The server is temporarily unavailable or starting up. Please try again in a few seconds.';
    default:
      return 'Something went wrong while communicating with the server. Please try again.';
  }
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

class ApiClient {
  private accessToken: string | null = null;
  private refreshPromise: Promise<string | null> | null = null;

  setToken(token: string | null) {
    this.accessToken = token;
  }

  getToken(): string | null {
    return this.accessToken;
  }

  async fetchWithAuth<T = unknown>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    // Attach Bearer token if present and not already specified
    if (this.accessToken && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    // JSON body stringification if not FormData
    if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    let res: Response;
    try {
      res = await fetch(url, {
        ...options,
        headers,
        credentials: 'include', // sends refresh cookie
      });
    } catch (err) {
      throw toFriendlyNetworkError(err);
    }

    // Handle 401 Token Expiration (Auto-refresh)
    if (res.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh')) {
      const newToken = await this.refreshToken();
      if (newToken) {
        headers['Authorization'] = `Bearer ${newToken}`;
        try {
          const retryRes = await fetch(url, {
            ...options,
            headers,
            credentials: 'include',
          });
          return this.parseResponse<T>(retryRes);
        } catch (err) {
          throw toFriendlyNetworkError(err);
        }
      }
    }

    return this.parseResponse<T>(res);
  }

  private async parseResponse<T>(res: Response): Promise<T> {
    const contentType = res.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');

    if (!res.ok) {
      if (isJson) {
        const errorBody = await res.json();
        const err = errorBody.error || {
          code: 'API_ERROR',
          message: errorBody.message || toFriendlyHttpMessage(res.status),
        };
        if (err.code === 'INTERNAL_SERVER_ERROR' && !err.message) {
          throw new Error(toFriendlyHttpMessage(500));
        }
        throw new Error(err.message || toFriendlyHttpMessage(res.status));
      }
      throw new Error(toFriendlyHttpMessage(res.status));
    }

    if (res.status === 204) {
      return {} as T;
    }

    return isJson ? await res.json() : ((await res.text()) as unknown as T);
  }

  private async refreshToken(): Promise<string | null> {
    if (this.refreshPromise) return this.refreshPromise;

    this.refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });

        if (!res.ok) {
          this.setToken(null);
          return null;
        }

        const data = await res.json();
        if (data.accessToken) {
          this.setToken(data.accessToken);
          return data.accessToken;
        }
        return null;
      } catch {
        this.setToken(null);
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }
}

export const api = new ApiClient();

