export const API_ORIGIN = (
  import.meta.env.VITE_API_URL || 'https://api.trishulindustries.online'
).replace(/\/$/, '');

export const API_BASE_URL = `${API_ORIGIN}/api`;
