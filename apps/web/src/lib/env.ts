/** API base URL — set VITE_API_URL in Netlify env vars for production */
export function getApiBase(): string {
  const url = import.meta.env.VITE_API_URL as string | undefined;
  if (url?.trim()) return url.replace(/\/$/, '');
  return '/api/v1';
}

/** True when deployed without VITE_API_URL (login will fail on Netlify) */
export function isMissingProductionApiUrl(): boolean {
  return import.meta.env.PROD && !import.meta.env.VITE_API_URL;
}
