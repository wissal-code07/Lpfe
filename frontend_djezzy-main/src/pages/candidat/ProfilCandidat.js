import React, { useState } from 'react';
import { Briefcase, GraduationCap, Languages, Pencil, Plus, Trash2, Wrench } from 'lucide-react';
import api, { messageErreur } from '../../api/client';
import { Alert, Avatar, Field, Loader, Modal, PageHeader, formatDate, useApi, useToast } from '../../components/ui';

const NIVEAUX_ETUDES = [
  ['bac', 'Baccalauréat'], ['formation', 'Formation professionnelle'], ['licence', 'Licence / Bac+3'],
  ['master', 'Master / Ingénieur / Bac+5'], ['doctorat', 'Doctorat'],
];
const NIVEAUX_LANGUE = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function completude(p) {
  const items = [p.profession, p.description, p.region, p.competences?.length, p.experiences?.length, p.formations?.length, p.langues?.length, p.telephone];
  return Math.round((items.filter(Boolean).length / items.length) * 100);
}

function Section({ icon: Icon, title, onAdd, children }) {
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="row" style={{ gap: 8 }}><Icon size={18} color="var(--primary)" />{title}</h3>
        {onAdd && <button className="btn btn-secondary btn-sm" onClick={onAdd}><Plus /> Ajouter</button>}
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
}

export default function ProfilCandidat() {
  const notify = useToast();
  const { data: p, setData, loading, error, reload } = useApi('/users/profile/candidat/');
  const { data: regions } = useApi('/regions/');
  const { data: referentiel } = useApi('/competences/');
  const [modal, setModal] = useState(null); // 'profil' | 'formation' | 'experience' | 'langue'
  const [form, setForm] = useState({});
  const [erreur, setErreur] = useState('');
  const [cInput, setCInput] = useState('');

  const ouvrir = (type, init) => { setErreur(''); setForm(init); setModal(type); };
  const fermer = () => setModal(null);
  const maj = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const enregistrer = async (e) => {
    e.preventDefault();
    setErreur('');
    try {
      if (modal === 'profil') {
        const { data } = await api.patch('/users/profile/candidat/', form);
        setData(data);
      } else {
        const url = { formation: '/formations/', experience: '/experiences/', langue: '/candidatlangues/' }[modal];
        await api.post(url, { ...form, date_fin: form.date_fin || null });
        await reload();
      }
      notify('Profil mis à jour.');
      fermer();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  };

  const supprimer = async (url) => {
    try { await api.delete(url); await reload(); notify('Élément supprimé.'); } catch (e) { notify(messageErreur(e), 'error'); }
  };

  const majCompetences = async (noms) => {
    try {
      const { data } = await api.patch('/users/profile/candidat/', { competences: noms });
      setData(data);
    } catch (e) { notify(messageErreur(e), 'error'); }
  };
  const ajouterCompetence = () => {
    const nom = cInput.trim();
    setCInput('');
    if (!nom || p.competences_detail.some((c) => c.nom.toLowerCase() === nom.toLowerCase())) return;
    majCompetences([...p.competences_detail.map((c) => c.nom), nom]);
  };

  if (loading) return <div className="page"><Loader /></div>;
  if (error) return <div className="page"><Alert>{error}</Alert></div>;

  const taux = completude({ ...p, competences: p.competences_detail });

  return (
    <div className="page">
      <PageHeader title="Mon profil" subtitle="Un profil complet améliore la précision de votre score d'adéquation." />
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,2fr)', gap: 20, alignItems: 'start' }}>
        <div className="stack">
          <div className="card card-body stack" style={{ alignItems: 'center', textAlign: 'center' }}>
            <Avatar prenom={p.prenom} nom={p.nom} size="lg" />
            <div>
              <h2 style={{ fontSize: 20 }}>{p.prenom} {p.nom}</h2>
              <p className="muted">{p.profession || 'Profession non renseignée'}</p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => ouvrir('profil', {
              prenom: p.prenom, nom: p.nom, telephone: p.telephone, profession: p.profession, description: p.description,
              region: p.region || '', date_naissance: p.date_naissance, sexe: p.sexe,
            })}><Pencil /> Modifier</button>
          </div>
          <div className="card card-body stack-sm">
            <div className="row-between"><b>Profil complété</b><b>{taux} %</b></div>
            <div className="score-pill" style={{ width: '100%' }}><div className="track"><div className="fill" style={{ width: `${taux}%`, background: taux >= 75 ? '#079455' : '#f79009' }} /></div></div>
            <p className="muted small">La complétude du profil fait partie des critères du modèle.</p>
          </div>
          <div className="card card-body">
            <dl className="kv" style={{ gridTemplateColumns: '110px 1fr' }}>
              <dt>E-mail</dt><dd style={{ wordBreak: 'break-all' }}>{p.email}</dd>
              <dt>Téléphone</dt><dd>{p.telephone || '—'}</dd>
              <dt>Région</dt><dd>{p.region_nom || '—'}</dd>
              <dt>Naissance</dt><dd>{formatDate(p.date_naissance)}</dd>
            </dl>
            {p.description && <p style={{ marginTop: 16, color: 'var(--gray-700)' }}>{p.description}</p>}
          </div>
        </div>

        <div className="stack">
          <Section icon={Wrench} title="Compétences">
            <div className="chips" style={{ marginBottom: 14 }}>
              {p.competences_detail.map((c) => (
                <span className="chip chip-remove" key={c.id} title="Retirer"
                  onClick={() => majCompetences(p.competences_detail.filter((x) => x.id !== c.id).map((x) => x.nom))}>{c.nom} ×</span>
              ))}
              {!p.competences_detail.length && <span className="muted small">Aucune compétence : c'est le critère le plus important du score.</span>}
            </div>
            <div className="row">
              <input className="input" list="ref-comp" placeholder="Ajouter une compétence…" value={cInput} onChange={(e) => setCInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ajouterCompetence(); } }} />
              <datalist id="ref-comp">{(referentiel || []).map((c) => <option key={c.id} value={c.nom} />)}</datalist>
              <button className="btn btn-secondary" onClick={ajouterCompetence}><Plus /> Ajouter</button>
            </div>
          </Section>

          <Section icon={Briefcase} title="Expériences" onAdd={() => ouvrir('experience', { poste: '', entreprise: '', date_debut: '', date_fin: '' })}>
            <div className="timeline">
              {p.experiences.map((x) => (
                <div className="timeline-item" key={x.id}>
                  <div className="dot"><Briefcase /></div>
                  <div style={{ flex: 1 }}><div className="t">{x.poste}</div><div className="s">{x.entreprise} · {formatDate(x.date_debut)} → {x.date_fin ? formatDate(x.date_fin) : "aujourd'hui"}</div></div>
                  <button className="btn btn-ghost btn-icon" onClick={() => supprimer(`/experiences/${x.id}/`)} aria-label="Supprimer"><Trash2 /></button>
                </div>
              ))}
              {!p.experiences.length && <span className="muted small">Aucune expérience renseignée.</span>}
            </div>
          </Section>

          <Section icon={GraduationCap} title="Formations" onAdd={() => ouvrir('formation', { titre: '', etablissement: '', niveau: 'licence', date_debut: '', date_fin: '' })}>
            <div className="timeline">
              {p.formations.map((f) => (
                <div className="timeline-item" key={f.id}>
                  <div className="dot"><GraduationCap /></div>
                  <div style={{ flex: 1 }}><div className="t">{f.titre}</div><div className="s">{f.etablissement} · {f.niveau_libelle} · {formatDate(f.date_debut)} → {f.date_fin ? formatDate(f.date_fin) : 'en cours'}</div></div>
                  <button className="btn btn-ghost btn-icon" onClick={() => supprimer(`/formations/${f.id}/`)} aria-label="Supprimer"><Trash2 /></button>
                </div>
              ))}
              {!p.formations.length && <span className="muted small">Aucune formation renseignée.</span>}
            </div>
          </Section>

          <Section icon={Languages} title="Langues" onAdd={() => ouvrir('langue', { langue_nom: '', niveau: 'B1' })}>
            <div className="chips">
              {p.langues.map((l) => (
                <span className="chip chip-remove" key={l.id} onClick={() => supprimer(`/candidatlangues/${l.id}/`)} title="Retirer">{l.langue_nom} · {l.niveau} ×</span>
              ))}
              {!p.langues.length && <span className="muted small">Aucune langue renseignée.</span>}
            </div>
          </Section>
        </div>
      </div>

      {modal && (
        <Modal title={{ profil: 'Modifier mon profil', formation: 'Ajouter une formation', experience: 'Ajouter une expérience', langue: 'Ajouter une langue' }[modal]}
          onClose={fermer}
          footer={<><button className="btn btn-secondary" onClick={fermer}>Annuler</button><button className="btn btn-primary" form="form-profil">Enregistrer</button></>}>
          <form id="form-profil" className="stack" onSubmit={enregistrer}>
            {erreur && <Alert>{erreur}</Alert>}
            {modal === 'profil' && (
              <div className="grid grid-2">
                <Field label="Prénom"><input className="input" required value={form.prenom} onChange={maj('prenom')} /></Field>
                <Field label="Nom"><input className="input" required value={form.nom} onChange={maj('nom')} /></Field>
                <Field label="Téléphone"><input className="input" value={form.telephone} onChange={maj('telephone')} /></Field>
                <Field label="Région">
                  <select className="select" value={form.region} onChange={maj('region')}>
                    <option value="">—</option>
                    {(regions || []).map((r) => <option key={r.id} value={r.id}>{r.libelle}</option>)}
                  </select>
                </Field>
                <div style={{ gridColumn: '1/-1' }}><Field label="Profession"><input className="input" value={form.profession} onChange={maj('profession')} /></Field></div>
                <div style={{ gridColumn: '1/-1' }}><Field label="Présentation"><textarea className="textarea" value={form.description} onChange={maj('description')} /></Field></div>
              </div>
            )}
            {modal === 'formation' && (
              <div className="grid grid-2">
                <Field label="Diplôme / formation"><input className="input" required value={form.titre} onChange={maj('titre')} /></Field>
                <Field label="Établissement"><input className="input" required value={form.etablissement} onChange={maj('etablissement')} /></Field>
                <Field label="Niveau"><select className="select" value={form.niveau} onChange={maj('niveau')}>{NIVEAUX_ETUDES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
                <span />
                <Field label="Début"><input className="input" type="date" required value={form.date_debut} onChange={maj('date_debut')} /></Field>
                <Field label="Fin" hint="Vide = en cours"><input className="input" type="date" value={form.date_fin} onChange={maj('date_fin')} /></Field>
              </div>
            )}
            {modal === 'experience' && (
              <div className="grid grid-2">
                <Field label="Poste"><input className="input" required value={form.poste} onChange={maj('poste')} /></Field>
                <Field label="Entreprise"><input className="input" required value={form.entreprise} onChange={maj('entreprise')} /></Field>
                <Field label="Début"><input className="input" type="date" required value={form.date_debut} onChange={maj('date_debut')} /></Field>
                <Field label="Fin" hint="Vide = poste actuel"><input className="input" type="date" value={form.date_fin} onChange={maj('date_fin')} /></Field>
              </div>
            )}
            {modal === 'langue' && <LangueForm form={form} setForm={setForm} />}
          </form>
        </Modal>
      )}
    </div>
  );
}

function LangueForm({ form, setForm }) {
  const { data: langues } = useApi('/langues/');
  return (
    <div className="grid grid-2">
      <Field label="Langue">
        <input className="input" list="ref-langues" required placeholder="ex. Anglais" value={form.langue_nom}
          onChange={(e) => setForm({ ...form, langue_nom: e.target.value })} />
        <datalist id="ref-langues">{(langues || []).map((l) => <option key={l.id} value={l.nom} />)}</datalist>
      </Field>
      <Field label="Niveau">
        <select className="select" value={form.niveau} onChange={(e) => setForm({ ...form, niveau: e.target.value })}>
          {NIVEAUX_LANGUE.map((n) => <option key={n}>{n}</option>)}
        </select>
      </Field>
    </div>
  );
}
