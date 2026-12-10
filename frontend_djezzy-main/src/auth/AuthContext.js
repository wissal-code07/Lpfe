import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import api, { session } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (session.access ? session.user : null));

  const connecter = useCallback(async (identifiant, password, espace = 'candidat') => {
    const url = espace === 'admin' ? '/users/admin/login/' : '/users/login/';
    const { data } = await api.post(url, { username: identifiant, password });
    session.save(data);
    setUser(data.user);
    return data.user;
  }, []);

  const ouvrirSession = useCallback((data) => {
    session.save(data);
    setUser(data.user);
  }, []);

  const deconnecter = useCallback(async () => {
    const refresh = session.refresh;
    const role = session.user?.role;
    session.clear();
    setUser(null);
    if (refresh) api.post('/users/logout/', { refresh }).catch(() => {});
    return role;
  }, []);

  const value = useMemo(() => ({ user, connecter, ouvrirSession, deconnecter }), [user, connecter, ouvrirSession, deconnecter]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/** Protège un espace : redirige vers la bonne page de connexion. */
export function RequireRole({ role, children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to={role === 'admin' ? '/connexion-admin' : '/connexion'} state={{ from: location }} replace />;
  }
  if (user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/dashboard' : '/offres-candidats'} replace />;
  }
  return children;
}
