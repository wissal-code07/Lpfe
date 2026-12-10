import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Megaphone, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import api, { messageErreur } from '../../api/client';
import { Alert, Empty, Loader, PageHeader, formatDate, useApi, useToast } from '../../components/ui';

export default function Annonces() {
  const notify = useToast();
  const { data, setData, loading, error } = useApi('/offres/');
  const { data: departements } = useApi('/departements/');
  const [q, setQ] = useState('');
  const [dep, setDep] = useState('');

  const liste = useMemo(() => (data || []).filter((o) =>
    (!dep || String(o.departement) === dep) && (!q || o.titre.toLowerCase().includes(q.toLowerCase()))
  ), [data, q, dep]);

  const supprimer = async (o) => {
    if (!window.confirm(`Supprimer l'annonce « ${o.titre} » et ses ${o.nb_candidatures} candidature(s) ?`)) return;
    try {
      await api.delete(`/offres/${o.id_offre}/`);
      setData(data.filter((x) => x.id_offre !== o.id_offre));
      notify('Annonce supprimée.');
    } catch (e) { notify(messageErreur(e), 'error'); }
  };

  const basculer = async (o) => {
    try {
      const { data: maj } = await api.patch(`/offres/${o.id_offre}/`, { est_active: !o.est_active });
      setData(data.map((x) => (x.id_offre === o.id_offre ? { ...x, ...maj } : x)));
      notify(maj.est_active ? 'Annonce publiée.' : 'Annonce dépubliée.');
    } catch (e) { notify(messageErreur(e), 'error'); }
  };

  return (
    <div className="page">
      <PageHeader title="Annonces" subtitle="Gérez les offres d'emploi de votre région.">
        <Link to="/cree-offre" className="btn btn-primary"><Plus /> Nouvelle annonce</Link>
      </PageHeader>
      <div className="filters" style={{ marginBottom: 16 }}>
        <div className="input-icon"><Search /><input className="input" placeholder="Rechercher une annonce…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="select" value={dep} onChange={(e) => setDep(e.target.value)}>
          <option value="">Tous les départements</option>
          {(departements || []).map((d) => <option key={d.id_departement} value={d.id_departement}>{d.nom_departement}</option>)}
        </select>
      </div>
      {loading && <Loader />}
      {error && <Alert>{error}</Alert>}
      {data && (
        <div className="card">
          {liste.length === 0 ? (
            <Empty icon={Megaphone} title="Aucune annonce" action={<Link to="/cree-offre" className="btn btn-primary"><Plus /> Créer une annonce</Link>} />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Poste</th><th>Département</th><th>Région</th><th>Contrat</th><th>Publiée le</th><th>Candidatures</th><th>Statut</th><th /></tr></thead>
                <tbody>
                  {liste.map((o) => (
                    <tr key={o.id_offre}>
                      <td><Link to={`/offres/${o.id_offre}`} style={{ fontWeight: 600 }}>{o.titre}</Link><div className="muted small">{o.competences_detail.map((c) => c.nom).slice(0, 3).join(' · ')}</div></td>
                      <td>{o.departement_nom || '—'}</td>
                      <td>{o.region_nom || '—'}</td>
                      <td>{o.type_contrat_libelle}</td>
                      <td className="nowrap">{formatDate(o.date_creation)}</td>
                      <td><Link to={`/candidats?offre=${o.id_offre}`} className="btn btn-ghost btn-sm"><Users /> {o.nb_candidatures}</Link></td>
                      <td>
                        <button className={`badge ${o.est_active ? 'badge-accepte' : ''}`} style={{ border: 0, cursor: 'pointer' }} onClick={() => basculer(o)} title="Cliquer pour changer">
                          {o.est_active ? 'Publiée' : 'Brouillon'}
                        </button>
                      </td>
                      <td className="nowrap" style={{ textAlign: 'right' }}>
                        <Link to={`/modifier-offre/${o.id_offre}`} className="btn btn-ghost btn-icon" aria-label="Modifier"><Pencil /></Link>
                        <button className="btn btn-ghost btn-icon" onClick={() => supprimer(o)} aria-label="Supprimer"><Trash2 /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
