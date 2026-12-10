import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BrainCircuit, Briefcase, CalendarCheck, FileText, LayoutDashboard, LogOut, Megaphone, Menu,
  Sparkles, UserRound, Users,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Avatar } from '../components/ui';
import { Brand } from './PublicLayout';

const MENUS = {
  admin: [
    { label: 'Pilotage' },
    { to: '/dashboard', icon: LayoutDashboard, text: 'Tableau de bord' },
    { to: '/annonces', icon: Megaphone, text: 'Annonces' },
    { to: '/candidats', icon: Users, text: 'Candidats', tag: 'IA' },
    { to: '/entretiens', icon: CalendarCheck, text: 'Entretiens' },
    { label: 'Intelligence artificielle' },
    { to: '/modele-ia', icon: BrainCircuit, text: 'Modèle XGBoost' },
    { label: 'Compte' },
    { to: '/profile-admin', icon: UserRound, text: 'Mon profil' },
  ],
  candidat: [
    { label: 'Mon espace' },
    { to: '/offres-candidats', icon: Sparkles, text: 'Offres pour moi' },
    { to: '/mes-candidatures', icon: FileText, text: 'Mes candidatures' },
    { to: '/profile-candidat', icon: UserRound, text: 'Mon profil' },
    { label: 'Site' },
    { to: '/offres-emploi', icon: Briefcase, text: 'Toutes les offres' },
  ],
};

export default function AppLayout({ role }) {
  const { user, deconnecter } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [location.pathname]);

  const logout = async () => {
    await deconnecter();
    navigate(role === 'admin' ? '/connexion-admin' : '/connexion');
  };

  return (
    <div className="app">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Brand sub={role === 'admin' ? 'Espace recruteur' : 'Espace candidat'} />
        <nav>
          {MENUS[role].map((item, i) =>
            item.label ? (
              <div className="nav-label" key={i}>{item.label}</div>
            ) : (
              <NavLink to={item.to} key={item.to}>
                <item.icon />{item.text}
                {item.tag && <span className="tag">{item.tag}</span>}
              </NavLink>
            )
          )}
        </nav>
        <div className="sidebar-user">
          <div className="person">
            <Avatar prenom={user?.prenom} nom={user?.nom} />
            <div style={{ minWidth: 0 }}>
              <div className="name">{user?.prenom} {user?.nom}</div>
              <div className="sub">{user?.email}</div>
            </div>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={logout} title="Se déconnecter" aria-label="Se déconnecter">
            <LogOut />
          </button>
        </div>
      </aside>
      <div className="app-main">
        <div className="app-topbar">
          <button className="btn btn-ghost btn-icon" onClick={() => setOpen(!open)} aria-label="Menu"><Menu /></button>
          <img src="/Logo_Djezzy_2015-1.png" alt="Djezzy" style={{ height: 30 }} />
          <span style={{ width: 34 }} />
        </div>
        <Outlet />
      </div>
    </div>
  );
}
