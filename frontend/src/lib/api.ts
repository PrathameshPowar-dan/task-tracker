import axios from 'axios';

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

const TOKEN_KEY = 'tt_token';
export const UNAUTHORIZED_EVENT = 'tt:unauthorized';

export const getToken = (): string | null =>
  typeof window === 'undefined' ? null : window.localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => window.localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => window.localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const errorMessage = (e: unknown): string =>
  e instanceof Error ? e.message : 'Something went wrong';

interface ErrorBody {
  error?: { message?: string; details?: unknown };
}

function extractMessage(data: unknown, status: number): string {
  const err = (data as ErrorBody | null)?.error;
  const details = err?.details;
  if (details && typeof details === 'object') {
    const [field, msgs] = Object.entries(details as Record<string, unknown>)[0] ?? [];
    if (field && Array.isArray(msgs) && typeof msgs[0] === 'string') return `${field}: ${msgs[0]}`;
  }
  return err?.message ?? `Request failed (${status})`;
}

const http = axios.create({ baseURL: API_URL });

interface Options {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = opts;
  const token = getToken();

  try {
    const res = await http.request<T>({
      url: path,
      method,
      data: body,
      headers: auth && token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    return (res.status === 204 ? undefined : res.data) as T;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      if (!err.response) throw new ApiError(0, 'Cannot reach the server. Please try again.');
      const status = err.response.status;
      if (status === 401 && auth) {
        clearToken();
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
      }
      throw new ApiError(status, extractMessage(err.response.data, status));
    }
    throw err;
  }
}