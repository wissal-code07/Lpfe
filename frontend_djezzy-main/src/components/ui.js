import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Inbox, Info, X } from 'lucide-react';
import api, { messageErreur } from '../api/client';

/* ---------- Formatage ---------- */
export const formatDate = (d) => {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return d;
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
};
export const initiales = (prenom = '', nom = '') =>
  `${(prenom || '').charAt(0)}${(nom || '').charAt(0)}`.toUpperCase() || '?';

/* ---------- Chargement de données ---------- */
export function useApi(url, { params, skip = false } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(!skip);
  const [error, setError] = useState(null);
  const key = JSON.stringify(params || {});

  const reload = useCallback(async () => {
    if (skip || !url) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(url, { params: JSON.parse(key) });
      setData(res.data);
    } catch (e) {
      setError(messageErreur(e));
    } finally {
      setLoading(false);
    }
  }, [url, key, skip]);

  useEffect(() => { reload(); }, [reload]);
  return { data, setData, loading, error, reload };
}

/* ---------- Notifications ---------- */
const ToastContext = createContext(() => {});
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const notify = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            {t.type === 'error' ? <AlertCircle /> : <CheckCircle2 />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);

/* ---------- Éléments de base ---------- */
export const Loader = ({ label = 'Chargement…' }) => (
  <div className="loader"><div className="spinner" /><span>{label}</span></div>
);

export const Empty = ({ icon: Icon = Inbox, title, children, action }) => (
  <div className="empty">
    <div className="empty-icon"><Icon size={22} /></div>
    <h3>{title}</h3>
    {children && <p>{children}</p>}
    {action && <div style={{ marginTop: 16 }}>{action}</div>}
  </div>
);

export const Alert = ({ type = 'error', children }) => (
  <div className={`alert alert-${type}`}>
    {type === 'error' ? <AlertCircle /> : type === 'success' ? <CheckCircle2 /> : <Info />}
    <div>{children}</div>
  </div>
);

export const StatutBadge = ({ statut, libelle }) => {
  const libelles = { en_attente: 'En attente', accepte: 'Acceptée', refuse: 'Refusée', programme: 'Programmé', complete: 'Terminé', annule: 'Annulé' };
  return <span className={`badge badge-${statut}`}>{libelle || libelles[statut] || statut}</span>;
};

export const Avatar = ({ prenom, nom, size }) => (
  <div className={`avatar ${size === 'lg' ? 'avatar-lg' : ''}`}>{initiales(prenom, nom)}</div>
);

export function Modal({ title, subtitle, onClose, children, footer, large }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${large ? 'modal-lg' : ''}`} role="dialog" aria-modal="true">
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: 18 }}>{title}</h2>
            {subtitle && <p className="muted" style={{ marginTop: 4 }}>{subtitle}</p>}
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Fermer"><X /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ title, onClose, children, actions }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="overlay drawer-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true">
        <div className="drawer-header">
          <h3>{title}</h3>
          <div className="row">
            {actions}
            <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Fermer"><X /></button>
          </div>
        </div>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}

export const StatCard = ({ label, value, sub, icon: Icon }) => (
  <div className="card stat">
    <div className="stat-top">
      <span className="stat-label">{label}</span>
      {Icon && <span className="stat-icon"><Icon /></span>}
    </div>
    <div className="stat-value">{value}</div>
    {sub && <div className="stat-sub">{sub}</div>}
  </div>
);

export const Field = ({ label, hint, error, children }) => (
  <div className="field">
    {label && <label>{label}</label>}
    {children}
    {hint && !error && <span className="hint">{hint}</span>}
    {error && <span className="error">{error}</span>}
  </div>
);

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="page-header">
    <div>
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
    {children && <div className="row wrap">{children}</div>}
  </div>
);
