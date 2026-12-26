import axios, { AxiosError } from 'axios';

function normalizeApiBase(raw?: string): string {
  if (!raw || !raw.trim()) return '/api';
  const cleaned = raw.trim().replace(/\/+$/, '');
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

const API_BASE = normalizeApiBase(import.meta.env.VITE_API_URL);

export const TOKEN_KEY = 'eduintern_auth_token';

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const ae = err as AxiosError<{ message?: string; error?: string }>;
    if (ae.response?.data?.message) return ae.response.data.message;
    if (ae.response?.data?.error) return ae.response.data.error;
    if (ae.message) return ae.message;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export async function downloadBlob(url: string, fallbackFilename: string): Promise<void> {
  const res = await api.get(url, { responseType: 'blob' });
  const contentDisposition = res.headers['content-disposition'];
  let filename = fallbackFilename;
  if (contentDisposition) {
    const match = /filename="?([^"]+)"?/i.exec(contentDisposition);
    if (match?.[1]) filename = match[1];
  }
  const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}
