import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, FileText, Trash2, Video, Users } from 'lucide-react';
import api, { messageErreur } from '../../api/client';
import { Alert, Empty, Loader, PageHeader, StatCard, StatutBadge, formatDate, useApi, useToast } from '../../components/ui';

export default function MesCandidatures() {
  const notify = useToast();
  const { data, setData, loading, error } = useApi('/candidatures/');
  const { data: entretiens } = useApi('/entretiens/');

  const retirer = async (c) => {
    if (!window.confirm(`Retirer votre candidature pour « ${c.offre_titre} » ?`)) return;
    try {
      await api.delete(`/candidatures/${c.id}/`);
      setData(data.filter((x) => x.id !== c.id));
      notify('Candidature retirée.');
    } catch (e) {
      notify(messageErreur(e), 'error');
    }
  };

  const compte = (s) => (data || []).filter((c) => c.statut === s).length;
  const prochains = (entretiens || []).filter((e) => e.etat === 'programme');

  return (
    <div className="page">
      <PageHeader title="Mes candidatures" subtitle="Suivez l'avancement de vos candidatures et vos entretiens." />
      {loading && <Loader />}
      {error && <Alert>{error}</Alert>}
      {data && (
        <div className="stack" style={{ gap: 24 }}>
          <div className="grid grid-4">
            <StatCard label="Candidatures" value={data.length} icon={FileText} />
            <StatCard label="En attente" value={compte('en_attente')} icon={Users} />
            <StatCard label="Retenues" value={compte('accepte')} icon={CalendarCheck} />
            <StatCard label="Entretiens prévus" value={prochains.length} icon={Video} />
          </div>

          {prochains.length > 0 && (
            <div className="card">
              <div className="card-header"><h3>Entretiens à venir</h3></div>
              <div className="card-body timeline">
                {prochains.map((e) => (
                  <div className="timeline-item" key={e.id_entretien}>
                    <div className="dot"><CalendarCheck /></div>
                    <div>
                      <div className="t">{e.offre_titre}</div>
                      <div className="s">{formatDate(e.date_entretien)} à {e.heure_entretien?.slice(0, 5)} · {e.type_libelle}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card">
            {data.length === 0 ? (
              <Empty icon={FileText} title="Aucune candidature pour le moment"
                action={<Link to="/offres-candidats" className="btn btn-primary">Voir les offres recommandées</Link>}>
                Postulez aux offres qui correspondent à votre profil.
              </Empty>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Poste</th><th>Région</th><th>Date</th><th>Statut</th><th /></tr></thead>
                  <tbody>
                    {data.map((c) => (
                      <tr key={c.id}>
                        <td><Link to={`/offres/${c.offre}`} style={{ fontWeight: 600 }}>{c.offre_titre}</Link></td>
                        <td>{c.offre_region || '—'}</td>
                        <td className="nowrap">{formatDate(c.date_postulation)}</td>
                        <td><StatutBadge statut={c.statut} /></td>
                        <td style={{ textAlign: 'right' }}>
                          {c.statut === 'en_attente' && (
                            <button className="btn btn-ghost btn-sm" onClick={() => retirer(c)}><Trash2 /> Retirer</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
