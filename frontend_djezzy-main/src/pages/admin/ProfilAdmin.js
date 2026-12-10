import React, { useState } from 'react';
import { KeyRound, Save } from 'lucide-react';
import api, { messageErreur } from '../../api/client';
import { Alert, Avatar, Field, Loader, PageHeader, useApi, useToast } from '../../components/ui';

export default function ProfilAdmin() {
  const notify = useToast();
  const { data: a, setData, loading, error } = useApi('/users/profile/admin/');
  const [mdp, setMdp] = useState({ ancien: '', nouveau: '', confirmation: '' });
  const [erreurMdp, setErreurMdp] = useState('');

  const maj = (k) => (e) => setData({ ...a, [k]: e.target.value });

  const enregistrer = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch('/users/profile/admin/', {
        nom_admin: a.nom_admin, prenom: a.prenom, telephone: a.telephone, adresse: a.adresse, date_naissance: a.date_naissance || null,
      });
      setData(data);
      notify('Profil enregistré.');
    } catch (err) { notify(messageErreur(err), 'error'); }
  };

  const changerMdp = async (e) => {
    e.preventDefault();
    setErreurMdp('');
    if (mdp.nouveau !== mdp.confirmation) return setErreurMdp('Les mots de passe ne correspondent pas.');
    try {
      await api.post('/users/password/', { ancien: mdp.ancien, nouveau: mdp.nouveau });
      setMdp({ ancien: '', nouveau: '', confirmation: '' });
      notify('Mot de passe modifié.');
    } catch (err) { setErreurMdp(messageErreur(err)); }
  };

  if (loading) return <div className="page"><Loader /></div>;
  if (error) return <div className="page"><Alert>{error}</Alert></div>;

  return (
    <div className="page" style={{ maxWidth: 1040 }}>
      <PageHeader title="Mon profil" subtitle="Vos informations de recruteur." />
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,2fr)', gap: 20, alignItems: 'start' }}>
        <div className="card card-body stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <Avatar prenom={a.prenom} nom={a.nom_admin} size="lg" />
          <div>
            <h2 style={{ fontSize: 20 }}>{a.prenom} {a.nom_admin}</h2>
            <p className="muted">Recruteur · {a.region_nom ? `Région ${a.region_nom}` : 'Toutes les régions'}</p>
          </div>
          <div className="metric" style={{ width: '100%' }}><div className="k">Annonces publiées</div><div className="v">{a.nb_offres}</div></div>
        </div>
        <div className="stack">
          <form className="card" onSubmit={enregistrer}>
            <div className="card-header"><h3>Informations personnelles</h3><button className="btn btn-primary btn-sm"><Save /> Enregistrer</button></div>
            <div className="card-body grid grid-2">
              <Field label="Prénom"><input className="input" value={a.prenom} onChange={maj('prenom')} /></Field>
              <Field label="Nom"><input className="input" value={a.nom_admin} onChange={maj('nom_admin')} /></Field>
              <Field label="E-mail" hint="Modifiable par l'administrateur uniquement"><input className="input" value={a.email_admin} disabled /></Field>
              <Field label="Téléphone"><input className="input" value={a.telephone} onChange={maj('telephone')} /></Field>
              <Field label="Adresse"><input className="input" value={a.adresse} onChange={maj('adresse')} /></Field>
              <Field label="Date de naissance"><input className="input" type="date" value={a.date_naissance || ''} onChange={maj('date_naissance')} /></Field>
            </div>
          </form>
          <form className="card" onSubmit={changerMdp}>
            <div className="card-header"><h3 className="row" style={{ gap: 8 }}><KeyRound size={18} color="var(--primary)" />Mot de passe</h3><button className="btn btn-secondary btn-sm">Modifier</button></div>
            <div className="card-body stack">
              {erreurMdp && <Alert>{erreurMdp}</Alert>}
              <div className="grid grid-3">
                <Field label="Actuel"><input className="input" type="password" required autoComplete="current-password" value={mdp.ancien} onChange={(e) => setMdp({ ...mdp, ancien: e.target.value })} /></Field>
                <Field label="Nouveau"><input className="input" type="password" required autoComplete="new-password" value={mdp.nouveau} onChange={(e) => setMdp({ ...mdp, nouveau: e.target.value })} /></Field>
                <Field label="Confirmation"><input className="input" type="password" required autoComplete="new-password" value={mdp.confirmation} onChange={(e) => setMdp({ ...mdp, confirmation: e.target.value })} /></Field>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
