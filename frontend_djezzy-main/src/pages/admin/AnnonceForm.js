import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Save } from 'lucide-react';
import api, { messageErreur } from '../../api/client';
import { Alert, Field, Loader, PageHeader, useApi, useToast } from '../../components/ui';

const VIDE = { titre: '', description: '', type_contrat: 'cdi', experience_min: 0, region: '', departement: '', competences: [], est_active: true };

export default function AnnonceForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const { data: regions } = useApi('/regions/');
  const { data: departements } = useApi('/departements/');
  const { data: referentiel, setData: setReferentiel } = useApi('/competences/');
  const [form, setForm] = useState(VIDE);
  const [chargement, setChargement] = useState(Boolean(id));
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [nouvelle, setNouvelle] = useState('');

  useEffect(() => {
    if (!id) return;
    api.get(`/offres/${id}/`).then(({ data }) => {
      setForm({ ...VIDE, ...data, region: data.region || '', departement: data.departement || '' });
    }).catch((e) => setErreur(messageErreur(e))).finally(() => setChargement(false));
  }, [id]);

  const maj = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const toggle = (cid) => setForm({ ...form, competences: form.competences.includes(cid) ? form.competences.filter((x) => x !== cid) : [...form.competences, cid] });

  const ajouterCompetence = async () => {
    const nom = nouvelle.trim();
    if (!nom) return;
    try {
      const { data } = await api.post('/competences/', { nom });
      if (!referentiel.some((c) => c.id === data.id)) setReferentiel([...referentiel, data].sort((a, b) => a.nom.localeCompare(b.nom)));
      if (!form.competences.includes(data.id)) setForm({ ...form, competences: [...form.competences, data.id] });
      setNouvelle('');
    } catch (e) { notify(messageErreur(e), 'error'); }
  };

  const submit = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    const payload = { ...form, region: form.region || null, departement: form.departement || null, experience_min: Number(form.experience_min) || 0 };
    try {
      if (id) await api.put(`/offres/${id}/`, payload);
      else await api.post('/offres/', payload);
      notify(id ? 'Annonce mise à jour.' : 'Annonce publiée.');
      navigate('/annonces');
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  };

  if (chargement) return <div className="page"><Loader /></div>;

  return (
    <div className="page" style={{ maxWidth: 980 }}>
      <Link to="/annonces" className="btn btn-ghost btn-sm" style={{ marginLeft: -12, marginBottom: 8 }}><ArrowLeft /> Annonces</Link>
      <PageHeader title={id ? "Modifier l'annonce" : 'Nouvelle annonce'} subtitle="Les compétences et l'expérience demandées sont utilisées par le modèle pour classer les candidats." />
      <form className="stack" onSubmit={submit}>
        {erreur && <Alert>{erreur}</Alert>}
        <div className="card card-body stack">
          <Field label="Intitulé du poste"><input className="input" required maxLength={100} value={form.titre} onChange={maj('titre')} placeholder="ex. Ingénieur réseaux 5G" /></Field>
          <Field label="Description"><textarea className="textarea" rows={7} required value={form.description} onChange={maj('description')} placeholder="Missions, environnement, profil recherché…" /></Field>
          <div className="grid grid-2">
            <Field label="Département">
              <select className="select" value={form.departement} onChange={maj('departement')}>
                <option value="">—</option>
                {(departements || []).map((d) => <option key={d.id_departement} value={d.id_departement}>{d.nom_departement}</option>)}
              </select>
            </Field>
            <Field label="Région" hint="Par défaut : votre région">
              <select className="select" value={form.region} onChange={maj('region')}>
                <option value="">Ma région</option>
                {(regions || []).map((r) => <option key={r.id} value={r.id}>{r.libelle}</option>)}
              </select>
            </Field>
            <Field label="Type de contrat">
              <select className="select" value={form.type_contrat} onChange={maj('type_contrat')}>
                <option value="cdi">CDI</option><option value="cdd">CDD</option><option value="stage">Stage</option><option value="alternance">Alternance</option>
              </select>
            </Field>
            <Field label="Expérience minimum (années)"><input className="input" type="number" min={0} max={30} value={form.experience_min} onChange={maj('experience_min')} /></Field>
          </div>
        </div>

        <div className="card card-body stack">
          <div className="row-between"><b>Compétences requises</b><span className="muted small">{form.competences.length} sélectionnée(s)</span></div>
          <div className="chips">
            {(referentiel || []).map((c) => (
              <button type="button" key={c.id} className={`chip ${form.competences.includes(c.id) ? 'chip-ok' : ''}`} style={{ cursor: 'pointer', border: form.competences.includes(c.id) ? '1px solid #abefc6' : '1px solid var(--border)' }} onClick={() => toggle(c.id)}>
                {c.nom}
              </button>
            ))}
          </div>
          <div className="row" style={{ maxWidth: 420 }}>
            <input className="input" placeholder="Nouvelle compétence…" value={nouvelle} onChange={(e) => setNouvelle(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ajouterCompetence(); } }} />
            <button type="button" className="btn btn-secondary" onClick={ajouterCompetence}><Plus /> Ajouter</button>
          </div>
        </div>

        <div className="row-between">
          <label className="checkbox"><input type="checkbox" checked={form.est_active} onChange={maj('est_active')} /> Publier l'annonce (visible par les candidats)</label>
          <div className="row">
            <Link to="/annonces" className="btn btn-secondary">Annuler</Link>
            <button className="btn btn-primary" disabled={envoi}><Save /> {envoi ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
