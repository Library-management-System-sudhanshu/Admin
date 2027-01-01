declare const __VITE_API_URL__: string | undefined;

const configuredUrl =
  typeof __VITE_API_URL__ !== 'undefined' && __VITE_API_URL__
    ? __VITE_API_URL__.trim()
    : '';

export const API_ORIGIN = configuredUrl.replace(/\/$/, '');

// Uses VITE_API_URL strictly from .env; falls back to relative '/api' only when unset (e.g. Node unit tests).
export const API_BASE_URL = API_ORIGIN ? `${API_ORIGIN}/api` : '/api';
