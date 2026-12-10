import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BrainCircuit, CalendarPlus, Check, Info, Mail, Phone, Search, Trophy, UserRound, Users, X,
} from 'lucide-react';
import api, { messageErreur } from '../../api/client';
import {
  Alert, Avatar, Drawer, Empty, Field, Loader, Modal, PageHeader, StatCard, StatutBadge, formatDate, useApi, useToast,
} from '../../components/ui';
import { CompetencesMatch, FactorList, NiveauBadge, Raisons, ScoreRing } from '../../components/Score';

export function PlanifierEntretien({ candidature, onClose, onDone }) {
  const notify = useToast();
  const [form, setForm] = useState({ date_entretien: '', heure_entretien: '10:00', type_entretien: 'presentiel', notes: '' });
  const [erreur, setErreur] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/entretiens/', { ...form, candidature: candidature.candidature_id });
      notify('Entretien planifié et invitation envoyée au candidat.');
      onDone();
    } catch (err) { setErreur(messageErreur(err)); }
  };
  return (
    <Modal title="Planifier un entretien" subtitle={`${candidature.candidat_nom} — ${candidature.offre_titre}`} onClose={onClose}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Annuler</button><button className="btn btn-primary" form="form-entretien"><CalendarPlus /> Planifier</button></>}>
      <form id="form-entretien" className="stack" onSubmit={submit}>
        {erreur && <Alert>{erreur}</Alert>}
        <div className="grid grid-2">
          <Field label="Date"><input className="input" type="date" required min={new Date().toISOString().slice(0, 10)} value={form.date_entretien} onChange={(e) => setForm({ ...form, date_entretien: e.target.value })} /></Field>
          <Field label="Heure"><input className="input" type="time" required value={form.heure_entretien} onChange={(e) => setForm({ ...form, heure_entretien: e.target.value })} /></Field>
        </div>
        <Field label="Format">
          <div className="segmented">
            {[['presentiel', 'Présentiel'], ['video', 'Appel vidéo']].map(([v, l]) => (
              <button type="button" key={v} className={form.type_entretien === v ? 'active' : ''} onClick={() => setForm({ ...form, type_entretien: v })}>{l}</button>
            ))}
          </div>
        </Field>
        <Field label="Notes internes (facultatif)"><textarea className="textarea" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
      </form>
    </Modal>
  );
}

function ProfilDrawer({ candidatId, onClose }) {
  const { data: c, loading, error } = useApi(`/users/candidats/${candidatId}/`);
  return (
    <Drawer title="Profil du candidat" onClose={onClose}>
      {loading && <Loader />}
      {error && <Alert>{error}</Alert>}
      {c && (
        <>
          <div className="person" style={{ gap: 14 }}>
            <Avatar prenom={c.prenom} nom={c.nom} size="lg" />
            <div>
              <h2 style={{ fontSize: 20 }}>{c.prenom} {c.nom}</h2>
              <div className="muted">{c.profession || '—'}</div>
            </div>
          </div>
          <dl className="kv">
            <dt>E-mail</dt><dd><a href={`mailto:${c.email}`} className="row" style={{ gap: 6 }}><Mail size={14} />{c.email}</a></dd>
            <dt>Téléphone</dt><dd className="row" style={{ gap: 6 }}><Phone size={14} />{c.telephone}</dd>
            <dt>Région</dt><dd>{c.region_nom || '—'}</dd>
          </dl>
          {c.description && <p style={{ color: 'var(--gray-700)' }}>{c.description}</p>}
          <div><div className="section-title">Compétences</div><div className="chips">{c.competences_detail.map((x) => <span className="chip" key={x.id}>{x.nom}</span>)}{!c.competences_detail.length && <span className="muted">—</span>}</div></div>
          <div>
            <div className="section-title">Expériences</div>
            <div className="timeline">
              {c.experiences.map((x) => <div className="timeline-item" key={x.id}><div><div className="t">{x.poste}</div><div className="s">{x.entreprise} · {formatDate(x.date_debut)} → {x.date_fin ? formatDate(x.date_fin) : "aujourd'hui"}</div></div></div>)}
              {!c.experiences.length && <span className="muted">—</span>}
            </div>
          </div>
          <div>
            <div className="section-title">Formations</div>
            <div className="timeline">
              {c.formations.map((f) => <div className="timeline-item" key={f.id}><div><div className="t">{f.titre}</div><div className="s">{f.etablissement} · {f.niveau_libelle}</div></div></div>)}
              {!c.formations.length && <span className="muted">—</span>}
            </div>
          </div>
          <div><div className="section-title">Langues</div><div className="chips">{c.langues.map((l) => <span className="chip" key={l.id}>{l.langue_nom} · {l.niveau}</span>)}{!c.langues.length && <span className="muted">—</span>}</div></div>
        </>
      )}
    </Drawer>
  );
}

function PanneauScore({ candidatureId, onStatut, onEntretien, onProfil }) {
  const { data: d, loading, error } = useApi(`/scoring/candidatures/${candidatureId}/`);
  if (loading) return <div className="card"><Loader label="Analyse du dossier…" /></div>;
  if (error) return <Alert>{error}</Alert>;
  return (
    <div className="card">
      <div className="card-body stack" style={{ gap: 20 }}>
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div className="person">
            <Avatar prenom={d.candidat_nom.split(' ')[0]} nom={d.candidat_nom.split(' ').slice(1).join(' ')} />
            <div style={{ minWidth: 0 }}>
              <div className="name">{d.candidat_nom}</div>
              <div className="sub">{d.offre_titre}</div>
            </div>
          </div>
          <StatutBadge statut={d.statut} />
        </div>

        <div className="row" style={{ gap: 20 }}>
          <ScoreRing score={d.score} size={104} stroke={9} large label="adéquation" />
          <div className="stack-sm" style={{ flex: 1 }}>
            <NiveauBadge niveau={d.niveau} libelle={`Profil ${d.niveau_libelle.toLowerCase()}`} />
            <p className="small muted">
              Probabilité estimée que ce dossier soit retenu. Point de départ moyen du modèle : <b>{Math.round(d.score_base)}</b>.
            </p>
          </div>
        </div>

        <Raisons points_forts={d.points_forts} points_faibles={d.points_faibles} />

        <div>
          <div className="section-title">Compétences requises</div>
          <CompetencesMatch communes={d.competences_communes} manquantes={d.competences_manquantes} />
        </div>

        <div>
          <div className="row-between" style={{ marginBottom: 4 }}>
            <div className="section-title" style={{ margin: 0 }}>Détail du score</div>
            <span className="small muted" title="Contributions SHAP calculées par XGBoost, converties en points de score">points</span>
          </div>
          <FactorList facteurs={d.facteurs} />
        </div>

        <div className="alert alert-info small"><Info /><span>Le score est une aide à la décision : il ne tient compte ni de l'âge ni du sexe, et la décision finale vous appartient.</span></div>

        <div className="stack-sm">
          <div className="row">
            <button className="btn btn-success" style={{ flex: 1 }} disabled={d.statut === 'accepte'} onClick={() => onStatut(d, 'accepte')}><Check /> Retenir</button>
            <button className="btn btn-danger-ghost" style={{ flex: 1 }} disabled={d.statut === 'refuse'} onClick={() => onStatut(d, 'refuse')}><X /> Refuser</button>
          </div>
          <div className="row">
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => onEntretien(d)}><CalendarPlus /> Entretien</button>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => onProfil(d.candidat_id)}><UserRound /> Profil complet</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Candidats() {
  const notify = useToast();
  const [offre, setOffre] = useState(() => new URLSearchParams(window.location.search).get('offre') || '');
  const [statut, setStatut] = useState('');
  const [q, setQ] = useState('');
  const [selection, setSelection] = useState(null);
  const [entretien, setEntretien] = useState(null);
  const [profil, setProfil] = useState(null);
  const [version, setVersion] = useState(0);

  const { data: offres } = useApi('/offres/');
  const params = useMemo(() => ({ ...(offre && { offre }), ...(statut && { statut }), v: version }), [offre, statut, version]);
  const { data, loading, error } = useApi('/scoring/candidatures/', { params });

  const liste = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (data || []).filter((c) => !t || `${c.candidat_nom} ${c.candidat_email} ${c.profession} ${c.offre_titre}`.toLowerCase().includes(t));
  }, [data, q]);

  useEffect(() => {
    if (liste.length && !liste.some((c) => c.candidature_id === selection)) setSelection(liste[0].candidature_id);
    if (!liste.length) setSelection(null);
  }, [liste, selection]);

  const changerStatut = async (c, s) => {
    try {
      await api.patch(`/candidatures/${c.candidature_id}/statut/`, { statut: s });
      notify(s === 'accepte' ? `${c.candidat_nom} a été retenu(e). Un e-mail lui a été envoyé.` : `Candidature de ${c.candidat_nom} refusée.`);
      setVersion((v) => v + 1);
    } catch (e) { notify(messageErreur(e), 'error'); }
  };

  const moyenne = liste.length ? Math.round(liste.reduce((s, c) => s + c.score, 0) / liste.length) : 0;
  const excellents = liste.filter((c) => c.niveau === 'excellent').length;
  const enAttente = liste.filter((c) => c.statut === 'en_attente').length;

  return (
    <div className="page">
      <PageHeader title="Candidats" subtitle="Candidatures classées par score d'adéquation XGBoost, avec l'explication de chaque score.">
        <Link to="/modele-ia" className="btn btn-secondary"><BrainCircuit /> Comprendre le modèle</Link>
      </PageHeader>

      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        <StatCard label="Candidatures" value={liste.length} icon={Users} />
        <StatCard label="Score moyen" value={liste.length ? moyenne : '—'} sub="sur 100" icon={BrainCircuit} />
        <StatCard label="Profils excellents" value={excellents} sub="score ≥ 75" icon={Trophy} />
        <StatCard label="À traiter" value={enAttente} sub="en attente de décision" icon={Info} />
      </div>

      <div className="filters" style={{ marginBottom: 16 }}>
        <div className="input-icon"><Search /><input className="input" placeholder="Rechercher un candidat…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="select" value={offre} onChange={(e) => setOffre(e.target.value)}>
          <option value="">Toutes les offres</option>
          {(offres || []).map((o) => <option key={o.id_offre} value={o.id_offre}>{o.titre}</option>)}
        </select>
        <select className="select" value={statut} onChange={(e) => setStatut(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="en_attente">En attente</option>
          <option value="accepte">Acceptées</option>
          <option value="refuse">Refusées</option>
        </select>
      </div>

      {error && <Alert>{error}</Alert>}
      {loading && !data ? <Loader label="Calcul des scores…" /> : (
        <div className="split">
          <div className="card">
            {liste.length === 0 ? (
              <Empty icon={Users} title="Aucune candidature">Aucune candidature ne correspond à ces critères.</Empty>
            ) : (
              <div className="table-wrap">
                <table className="table table-compact">
                  <thead><tr><th style={{ width: 32, paddingRight: 0 }}>#</th><th>Candidat</th><th>Offre</th><th>Score IA</th><th>Statut</th></tr></thead>
                  <tbody>
                    {liste.map((c) => {
                      const total = c.competences_communes.length + c.competences_manquantes.length;
                      return (
                        <tr key={c.candidature_id} className={`clickable ${selection === c.candidature_id ? 'selected' : ''}`} onClick={() => setSelection(c.candidature_id)}>
                          <td className="muted tabular" style={{ paddingRight: 0 }}>{c.rang}</td>
                          <td>
                            <div className="person">
                              <Avatar prenom={c.candidat_nom.split(' ')[0]} nom={c.candidat_nom.split(' ').slice(1).join(' ')} />
                              <div style={{ minWidth: 0, maxWidth: 190 }}><div className="name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.candidat_nom}</div><div className="sub">{c.profession || c.candidat_email}</div></div>
                            </div>
                          </td>
                          <td style={{ maxWidth: 180 }}>
                            <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.offre_titre}</div>
                            <div className="muted small nowrap">{total ? `${c.competences_communes.length}/${total} compétences` : formatDate(c.date_postulation)}</div>
                          </td>
                          <td className="nowrap">
                            <div className="row" style={{ gap: 8 }} title={`Profil ${c.niveau_libelle.toLowerCase()}`}>
                              <ScoreRing score={c.score} size={38} />
                              <span className="small" style={{ fontWeight: 550, color: 'var(--gray-600)' }}>{c.niveau_libelle}</span>
                            </div>
                          </td>
                          <td><StatutBadge statut={c.statut} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="sticky">
            {selection ? (
              <PanneauScore key={`${selection}-${version}`} candidatureId={selection} onStatut={changerStatut} onEntretien={setEntretien} onProfil={setProfil} />
            ) : (
              <div className="card"><Empty icon={BrainCircuit} title="Sélectionnez un candidat">Le détail du score s'affichera ici.</Empty></div>
            )}
          </div>
        </div>
      )}

      {entretien && <PlanifierEntretien candidature={entretien} onClose={() => setEntretien(null)} onDone={() => { setEntretien(null); setVersion((v) => v + 1); }} />}
      {profil && <ProfilDrawer candidatId={profil} onClose={() => setProfil(null)} />}
    </div>
  );
}
