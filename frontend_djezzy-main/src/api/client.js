import axios from 'axios';

export const API_URL = (process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');

const STORAGE = { access: 'access', refresh: 'refresh', user: 'user' };

export const session = {
  get access() { return localStorage.getItem(STORAGE.access); },
  get refresh() { return localStorage.getItem(STORAGE.refresh); },
  get user() {
    try { return JSON.parse(localStorage.getItem(STORAGE.user)); } catch { return null; }
  },
  save({ access, refresh, user }) {
    if (access) localStorage.setItem(STORAGE.access, access);
    if (refresh) localStorage.setItem(STORAGE.refresh, refresh);
    if (user) localStorage.setItem(STORAGE.user, JSON.stringify(user));
  },
  clear() {
    Object.values(STORAGE).forEach((k) => localStorage.removeItem(k));
    // anciennes clés utilisées par la version précédente
    ['access_token', 'refresh_token', 'admin_id', 'admin'].forEach((k) => localStorage.removeItem(k));
  },
};

const api = axios.create({ baseURL: API_URL, timeout: 30000 });

api.interceptors.request.use((config) => {
  const token = session.access;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthCall = original?.url?.includes('/users/login') || original?.url?.includes('/token/refresh');

    if (status === 401 && !original._retry && !isAuthCall && session.refresh) {
      original._retry = true;
      try {
        refreshing = refreshing || axios.post(`${API_URL}/token/refresh/`, { refresh: session.refresh });
        const { data } = await refreshing;
        session.save({ access: data.access, refresh: data.refresh });
        original.headers.Authorization = `Bearer ${data.access}`;
        return api(original);
      } catch (e) {
        const espaceAdmin = session.user?.role === 'admin';
        session.clear();
        window.location.assign(espaceAdmin ? '/connexion-admin' : '/connexion');
        return Promise.reject(e);
      } finally {
        refreshing = null;
      }
    }
    return Promise.reject(error);
  }
);

/** Transforme une erreur d'API en message lisible. */
export function messageErreur(error, defaut = 'Une erreur est survenue.') {
  if (!error?.response) return "Impossible de joindre le serveur. Vérifiez que le backend est démarré.";
  const data = error.response.data;
  if (!data) return defaut;
  if (typeof data === 'string') return defaut;
  if (data.detail) return data.detail;
  if (Array.isArray(data)) return data.join(' ');
  const premier = Object.entries(data)[0];
  if (premier) {
    const [champ, msg] = premier;
    const texte = Array.isArray(msg) ? msg.join(' ') : typeof msg === 'object' ? JSON.stringify(msg) : msg;
    return champ === 'non_field_errors' ? texte : `${champ} : ${texte}`;
  }
  return defaut;
}

export default api;
