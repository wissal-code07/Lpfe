import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Lock, Plus, Trash2, User } from 'lucide-react';
import api, { messageErreur } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { Alert, Field, useApi } from '../../components/ui';

const NIVEAUX_ETUDES = [
  ['bac', 'Baccalauréat'], ['formation', 'Formation professionnelle'], ['licence', 'Licence / Bac+3'],
  ['master', 'Master / Ingénieur / Bac+5'], ['doctorat', 'Doctorat'],
];
const NIVEAUX_LANGUE = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const ETAPES = ['Compte', 'Profil', 'Parcours', 'Compétences'];

export function AuthAside({ titre, texte, points }) {
  return (
    <aside className="auth-aside">
      <img src="/Logo_Djezzy_2015-1.png" alt="Djezzy" style={{ height: 48, width: 'auto', alignSelf: 'flex-start' }} />
      <div>
        <h2>{titre}</h2>
        <p>{texte}</p>
        <ul>{points.map((p) => <li key={p}><CheckCircle2 />{p}</li>)}</ul>
      </div>
      <span className="small" style={{ color: 'var(--gray-400)' }}>© Djezzy</span>
    </aside>
  );
}

function FormulaireConnexion({ onInscription }) {
  const { connecter } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ identifiant: '', password: '' });
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      await connecter(form.identifiant, form.password, 'candidat');
      navigate(location.state?.from?.pathname || '/offres-candidats', { replace: true });
    } catch (err) {
      setErreur(messageErreur(err, 'Connexion impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="auth-box">
      <h1>Bon retour parmi nous</h1>
      <p>Connectez-vous pour suivre vos candidatures et découvrir vos offres recommandées.</p>
      <form className="stack" onSubmit={submit}>
        {erreur && <Alert>{erreur}</Alert>}
        <Field label="Nom d'utilisateur ou e-mail">
          <div className="input-icon"><User /><input className="input" autoComplete="username" required value={form.identifiant} onChange={(e) => setForm({ ...form, identifiant: e.target.value })} /></div>
        </Field>
        <Field label="Mot de passe">
          <div className="input-icon"><Lock /><input className="input" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
        </Field>
        <button className="btn btn-primary btn-lg btn-block" disabled={envoi}>{envoi ? 'Connexion…' : 'Se connecter'}</button>
        <p className="muted" style={{ textAlign: 'center' }}>
          Pas encore de compte ? <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--primary)' }} onClick={onInscription}>Créer un compte</button>
        </p>
        <p className="muted small" style={{ textAlign: 'center' }}>Vous êtes recruteur ? <Link to="/connexion-admin" style={{ color: 'var(--primary)', fontWeight: 550 }}>Espace recruteur</Link></p>
      </form>
    </div>
  );
}

function Stepper({ etape }) {
  return (
    <div className="stepper">
      {ETAPES.map((e, i) => (
        <div key={e} className={`st ${i < etape ? 'done' : i === etape ? 'current' : ''}`}>
          <div className="bar" /><span>{i + 1}. {e}</span>
        </div>
      ))}
    </div>
  );
}

function FormulaireInscription({ onConnexion }) {
  const { ouvrirSession } = useAuth();
  const navigate = useNavigate();
  const { data: regions } = useApi('/regions/');
  const { data: referentiel } = useApi('/competences/');
  const [etape, setEtape] = useState(0);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [compte, setCompte] = useState({ username: '', email: '', password: '', password2: '', accept: false });
  const [profil, setProfil] = useState({ first_name: '', last_name: '', sexe: '', date_naissance: '', telephone: '', region: '', profession: '', description: '' });
  const [formations, setFormations] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [competences, setCompetences] = useState([]);
  const [langues, setLangues] = useState([{ nom: 'Arabe', niveau: 'C2' }, { nom: 'Français', niveau: 'B2' }]);
  const [fInput, setFInput] = useState({ titre: '', etablissement: '', niveau: 'licence', date_debut: '', date_fin: '' });
  const [eInput, setEInput] = useState({ poste: '', entreprise: '', date_debut: '', date_fin: '' });
  const [cInput, setCInput] = useState('');
  const [lInput, setLInput] = useState({ nom: '', niveau: 'B1' });

  const suivant = (e) => {
    e.preventDefault();
    setErreur('');
    if (etape === 0) {
      if (compte.password !== compte.password2) return setErreur('Les mots de passe ne correspondent pas.');
      if (compte.password.length < 8) return setErreur('Le mot de passe doit contenir au moins 8 caractères.');
      if (!compte.accept) return setErreur("Veuillez accepter les conditions d'utilisation.");
    }
    if (etape === 1 && !profil.sexe) return setErreur('Veuillez indiquer votre sexe.');
    setEtape(etape + 1);
  };

  const ajouterFormation = () => {
    if (!fInput.titre || !fInput.etablissement || !fInput.date_debut) return setErreur('Titre, établissement et date de début sont obligatoires.');
    setErreur('');
    setFormations([...formations, { ...fInput, date_fin: fInput.date_fin || null }]);
    setFInput({ titre: '', etablissement: '', niveau: 'licence', date_debut: '', date_fin: '' });
  };
  const ajouterExperience = () => {
    if (!eInput.poste || !eInput.entreprise || !eInput.date_debut) return setErreur('Poste, entreprise et date de début sont obligatoires.');
    setErreur('');
    setExperiences([...experiences, { ...eInput, date_fin: eInput.date_fin || null }]);
    setEInput({ poste: '', entreprise: '', date_debut: '', date_fin: '' });
  };
  const ajouterCompetence = () => {
    const nom = cInput.trim();
    if (nom && !competences.some((c) => c.toLowerCase() === nom.toLowerCase())) setCompetences([...competences, nom]);
    setCInput('');
  };
  const ajouterLangue = () => {
    const nom = lInput.nom.trim();
    if (nom && !langues.some((l) => l.nom.toLowerCase() === nom.toLowerCase())) setLangues([...langues, { ...lInput, nom }]);
    setLInput({ nom: '', niveau: 'B1' });
  };

  const terminer = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      const { data } = await api.post('/users/register/candidat/', {
        ...compte, ...profil, formations, experiences, competences, langues,
      });
      ouvrirSession(data);
      navigate('/offres-candidats', { replace: true });
    } catch (err) {
      setErreur(messageErreur(err, "Erreur lors de l'inscription."));
    } finally {
      setEnvoi(false);
    }
  };

  const setC = (k) => (e) => setCompte({ ...compte, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const setP = (k) => (e) => setProfil({ ...profil, [k]: e.target.value });

  return (
    <div className="auth-box wide">
      <h1>Créer votre profil candidat</h1>
      <p>Un profil complet améliore la précision de vos recommandations.</p>
      <Stepper etape={etape} />
      <form className="stack" onSubmit={etape === 3 ? terminer : suivant}>
        {erreur && <Alert>{erreur}</Alert>}

        {etape === 0 && (
          <>
            <div className="grid grid-2">
              <Field label="Nom d'utilisateur"><input className="input" required autoComplete="username" value={compte.username} onChange={setC('username')} /></Field>
              <Field label="E-mail"><input className="input" type="email" required autoComplete="email" value={compte.email} onChange={setC('email')} /></Field>
              <Field label="Mot de passe" hint="8 caractères minimum"><input className="input" type="password" required autoComplete="new-password" value={compte.password} onChange={setC('password')} /></Field>
              <Field label="Confirmer le mot de passe"><input className="input" type="password" required autoComplete="new-password" value={compte.password2} onChange={setC('password2')} /></Field>
            </div>
            <label className="checkbox"><input type="checkbox" checked={compte.accept} onChange={setC('accept')} /> J'accepte les conditions d'utilisation et le traitement de mes données.</label>
          </>
        )}

        {etape === 1 && (
          <div className="grid grid-2">
            <Field label="Prénom"><input className="input" required value={profil.first_name} onChange={setP('first_name')} /></Field>
            <Field label="Nom"><input className="input" required value={profil.last_name} onChange={setP('last_name')} /></Field>
            <Field label="Date de naissance"><input className="input" type="date" required value={profil.date_naissance} onChange={setP('date_naissance')} /></Field>
            <Field label="Sexe">
              <div className="segmented">
                {[['homme', 'Homme'], ['femme', 'Femme']].map(([v, l]) => (
                  <button type="button" key={v} className={profil.sexe === v ? 'active' : ''} onClick={() => setProfil({ ...profil, sexe: v })}>{l}</button>
                ))}
              </div>
            </Field>
            <Field label="Téléphone"><input className="input" type="tel" required value={profil.telephone} onChange={setP('telephone')} /></Field>
            <Field label="Région">
              <select className="select" required value={profil.region} onChange={setP('region')}>
                <option value="">Sélectionner</option>
                {(regions || []).map((r) => <option key={r.id} value={r.id}>{r.libelle}</option>)}
              </select>
            </Field>
            <div style={{ gridColumn: '1 / -1' }}>
              <Field label="Profession / intitulé recherché"><input className="input" placeholder="ex. Ingénieur réseaux" value={profil.profession} onChange={setP('profession')} /></Field>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <Field label="Présentation (facultatif)"><textarea className="textarea" rows={3} value={profil.description} onChange={setP('description')} /></Field>
            </div>
          </div>
        )}

        {etape === 2 && (
          <>
            <div className="section-title">Formations</div>
            {formations.map((f, i) => (
              <div className="list-item" key={i}>
                <div><div className="t">{f.titre}</div><div className="s">{f.etablissement} · {f.date_debut} → {f.date_fin || 'en cours'}</div></div>
                <button type="button" className="btn btn-ghost btn-icon" onClick={() => setFormations(formations.filter((_, j) => j !== i))}><Trash2 /></button>
              </div>
            ))}
            <div className="card card-body grid grid-2" style={{ background: 'var(--gray-25)' }}>
              <Field label="Diplôme / formation"><input className="input" value={fInput.titre} onChange={(e) => setFInput({ ...fInput, titre: e.target.value })} /></Field>
              <Field label="Établissement"><input className="input" value={fInput.etablissement} onChange={(e) => setFInput({ ...fInput, etablissement: e.target.value })} /></Field>
              <Field label="Niveau">
                <select className="select" value={fInput.niveau} onChange={(e) => setFInput({ ...fInput, niveau: e.target.value })}>
                  {NIVEAUX_ETUDES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </Field>
              <div className="grid grid-2">
                <Field label="Début"><input className="input" type="date" value={fInput.date_debut} onChange={(e) => setFInput({ ...fInput, date_debut: e.target.value })} /></Field>
                <Field label="Fin" hint="Vide = en cours"><input className="input" type="date" value={fInput.date_fin} onChange={(e) => setFInput({ ...fInput, date_fin: e.target.value })} /></Field>
              </div>
              <div><button type="button" className="btn btn-secondary btn-sm" onClick={ajouterFormation}><Plus /> Ajouter la formation</button></div>
            </div>

            <div className="section-title" style={{ marginTop: 8 }}>Expériences professionnelles</div>
            {experiences.map((x, i) => (
              <div className="list-item" key={i}>
                <div><div className="t">{x.poste}</div><div className="s">{x.entreprise} · {x.date_debut} → {x.date_fin || "aujourd'hui"}</div></div>
                <button type="button" className="btn btn-ghost btn-icon" onClick={() => setExperiences(experiences.filter((_, j) => j !== i))}><Trash2 /></button>
              </div>
            ))}
            <div className="card card-body grid grid-2" style={{ background: 'var(--gray-25)' }}>
              <Field label="Poste"><input className="input" value={eInput.poste} onChange={(e) => setEInput({ ...eInput, poste: e.target.value })} /></Field>
              <Field label="Entreprise"><input className="input" value={eInput.entreprise} onChange={(e) => setEInput({ ...eInput, entreprise: e.target.value })} /></Field>
              <Field label="Début"><input className="input" type="date" value={eInput.date_debut} onChange={(e) => setEInput({ ...eInput, date_debut: e.target.value })} /></Field>
              <Field label="Fin" hint="Vide = poste actuel"><input className="input" type="date" value={eInput.date_fin} onChange={(e) => setEInput({ ...eInput, date_fin: e.target.value })} /></Field>
              <div><button type="button" className="btn btn-secondary btn-sm" onClick={ajouterExperience}><Plus /> Ajouter l'expérience</button></div>
            </div>
          </>
        )}

        {etape === 3 && (
          <>
            <Field label="Compétences" hint="Choisissez dans la liste ou saisissez une nouvelle compétence, puis Entrée.">
              <div className="row">
                <input className="input" list="ref-competences" value={cInput} onChange={(e) => setCInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ajouterCompetence(); } }} />
                <button type="button" className="btn btn-secondary" onClick={ajouterCompetence}><Plus /> Ajouter</button>
              </div>
              <datalist id="ref-competences">{(referentiel || []).map((c) => <option key={c.id} value={c.nom} />)}</datalist>
            </Field>
            <div className="chips">
              {competences.map((c) => <span className="chip chip-remove" key={c} onClick={() => setCompetences(competences.filter((x) => x !== c))}>{c} ×</span>)}
              {!competences.length && <span className="muted small">Aucune compétence ajoutée.</span>}
            </div>
            <div className="section-title" style={{ marginTop: 8 }}>Langues</div>
            <div className="chips">
              {langues.map((l) => <span className="chip chip-remove" key={l.nom} onClick={() => setLangues(langues.filter((x) => x.nom !== l.nom))}>{l.nom} · {l.niveau} ×</span>)}
            </div>
            <div className="row">
              <input className="input" placeholder="Langue (ex. Anglais)" value={lInput.nom} onChange={(e) => setLInput({ ...lInput, nom: e.target.value })} />
              <select className="select" style={{ width: 110 }} value={lInput.niveau} onChange={(e) => setLInput({ ...lInput, niveau: e.target.value })}>
                {NIVEAUX_LANGUE.map((n) => <option key={n}>{n}</option>)}
              </select>
              <button type="button" className="btn btn-secondary" onClick={ajouterLangue}><Plus /> Ajouter</button>
            </div>
          </>
        )}

        <div className="row-between" style={{ marginTop: 8 }}>
          {etape > 0 ? (
            <button type="button" className="btn btn-secondary" onClick={() => { setErreur(''); setEtape(etape - 1); }}><ArrowLeft /> Précédent</button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={onConnexion}>J'ai déjà un compte</button>
          )}
          {etape < 3 ? (
            <button className="btn btn-primary">Continuer <ArrowRight /></button>
          ) : (
            <button className="btn btn-primary" disabled={envoi}><Check /> {envoi ? 'Création…' : 'Créer mon profil'}</button>
          )}
        </div>
      </form>
    </div>
  );
}

export default function Connexion() {
  const [params, setParams] = useSearchParams();
  const inscription = params.get('inscription') === '1';
  return (
    <div className="auth-page">
      <AuthAside
        titre="Votre prochain poste vous attend"
        texte="Un seul profil pour postuler à toutes nos offres et suivre vos candidatures en temps réel."
        points={['Offres classées selon votre profil', 'Score d’adéquation expliqué', 'Suivi des candidatures et entretiens']}
      />
      <div className="auth-main">
        {inscription
          ? <FormulaireInscription onConnexion={() => setParams({})} />
          : <FormulaireConnexion onInscription={() => setParams({ inscription: '1' })} />}
      </div>
    </div>
  );
}
