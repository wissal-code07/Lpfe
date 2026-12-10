import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { messageErreur } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { Alert, Field } from '../../components/ui';
import { AuthAside } from './Connexion';

export default function ConnexionAdmin() {
  const { connecter } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      await connecter(form.email, form.password, 'admin');
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (err) {
      setErreur(messageErreur(err, 'Connexion impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="auth-page">
      <AuthAside
        titre="Espace recruteur"
        texte="Publiez vos annonces, analysez les candidatures avec le score IA et planifiez vos entretiens."
        points={['Classement automatique des candidats', 'Explication de chaque score', 'Tableau de bord par région']}
      />
      <div className="auth-main" style={{ alignItems: 'center' }}>
        <div className="auth-box">
          <h1>Connexion recruteur</h1>
          <p>Accès réservé aux équipes RH de Djezzy.</p>
          <form className="stack" onSubmit={submit}>
            {erreur && <Alert>{erreur}</Alert>}
            <Field label="E-mail professionnel">
              <div className="input-icon"><Mail /><input className="input" type="text" autoComplete="username" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            </Field>
            <Field label="Mot de passe">
              <div className="input-icon"><Lock /><input className="input" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
            </Field>
            <button className="btn btn-primary btn-lg btn-block" disabled={envoi}>{envoi ? 'Connexion…' : 'Se connecter'}</button>
            <p className="muted small" style={{ textAlign: 'center' }}>Mot de passe oublié ? Contactez l'administrateur de la plateforme.</p>
          </form>
        </div>
      </div>
    </div>
  );
}
