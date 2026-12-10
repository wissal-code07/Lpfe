import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

export const Brand = ({ sub = 'Recrutement' }) => (
  <Link to="/" className="brand">
    <img src="/Logo_Djezzy_2015-1.png" alt="Djezzy" />
    <div>Djezzy<small>{sub}</small></div>
  </Link>
);

export default function PublicLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [location.pathname]);

  const espace = user ? (user.role === 'admin' ? '/dashboard' : '/offres-candidats') : null;

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <Brand />
          <nav className={`nav ${open ? 'open' : ''}`}>
            <NavLink to="/" end>Accueil</NavLink>
            <NavLink to="/offres-emploi">Offres d'emploi</NavLink>
            <NavLink to="/a-propos">À propos</NavLink>
            <NavLink to="/contact">Contact</NavLink>
            <span style={{ width: 12 }} />
            {espace ? (
              <Link to={espace} className="btn btn-primary">Mon espace</Link>
            ) : (
              <>
                <Link to="/connexion-admin" className="btn btn-ghost">Espace recruteur</Link>
                <Link to="/connexion" className="btn btn-primary">Se connecter</Link>
              </>
            )}
          </nav>
          <button className="btn btn-ghost btn-icon nav-toggle" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main className="public-main"><Outlet /></main>
      <footer className="footer">
        <div className="container footer-inner">
          <span>© {new Date().getFullYear()} Djezzy — Plateforme de recrutement</span>
          <div className="row" style={{ gap: 20 }}>
            <Link to="/offres-emploi">Offres</Link>
            <Link to="/a-propos">À propos</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/connexion-admin">Recruteurs</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
