import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, CalendarCheck, FileText, Percent, Plus } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import ChartView from '../../components/Chart';
import { Alert, Empty, Loader, PageHeader, StatCard, StatutBadge, useApi } from '../../components/ui';
import { NiveauBadge, ScoreBar } from '../../components/Score';

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export default function Dashboard() {
  const { user } = useAuth();
  const { data: s, loading, error } = useApi('/dashboard/');
  const { data: scores } = useApi('/scoring/candidatures/', { params: { statut: 'en_attente' } });

  const lineData = useMemo(() => s && {
    labels: s.candidatures_par_mois.map((p) => { const [y, m] = p.mois.split('-'); return `${MOIS[+m - 1]} ${y.slice(2)}`; }),
    datasets: [{
      label: 'Candidatures', data: s.candidatures_par_mois.map((p) => p.n),
      borderColor: '#e2001a', backgroundColor: 'rgba(226,0,26,.08)', fill: true, tension: .35, pointRadius: 3, pointBackgroundColor: '#e2001a',
    }],
  }, [s]);

  const doughnutData = useMemo(() => s && {
    labels: ['En attente', 'Acceptées', 'Refusées'],
    datasets: [{
      data: [s.candidatures_par_statut.en_attente, s.candidatures_par_statut.accepte, s.candidatures_par_statut.refuse],
      backgroundColor: ['#f79009', '#079455', '#e2001a'], borderWidth: 0,
    }],
  }, [s]);

  const lineOptions = useMemo(() => ({
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#efeff1' } }, x: { grid: { display: false } } },
  }), []);
  const doughnutOptions = useMemo(() => ({ cutout: '68%', plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } } }), []);

  if (loading) return <div className="page"><Loader /></div>;
  if (error) return <div className="page"><Alert>{error}</Alert></div>;

  return (
    <div className="page">
      <PageHeader title={`Bonjour ${user?.prenom || ''}`} subtitle="Voici l'activité de recrutement de votre région.">
        <Link to="/cree-offre" className="btn btn-primary"><Plus /> Nouvelle annonce</Link>
      </PageHeader>

      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        <StatCard label="Offres actives" value={s.offres_actives} sub={`${s.offres_total} au total`} icon={BriefcaseBusiness} />
        <StatCard label="Candidatures" value={s.candidatures_total} sub={`${s.candidatures_par_statut.en_attente} en attente`} icon={FileText} />
        <StatCard label="Taux d'acceptation" value={s.taux_acceptation == null ? '—' : `${s.taux_acceptation} %`} sub="sur les dossiers traités" icon={Percent} />
        <StatCard label="Entretiens à venir" value={s.entretiens_a_venir} icon={CalendarCheck} />
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr)', gap: 20, marginBottom: 20 }}>
        <div className="card">
          <div className="card-header"><h3>Candidatures reçues</h3><span className="muted small">6 derniers mois</span></div>
          <div className="card-body">{s.candidatures_par_mois.length ? <ChartView type="line" data={lineData} options={lineOptions} /> : <Empty title="Pas encore de données" />}</div>
        </div>
        <div className="card">
          <div className="card-header"><h3>Répartition par statut</h3></div>
          <div className="card-body">{s.candidatures_total ? <ChartView type="doughnut" data={doughnutData} options={doughnutOptions} /> : <Empty title="Aucune candidature" />}</div>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Meilleurs dossiers à traiter</h3>
            <Link to="/candidats" className="btn btn-ghost btn-sm">Tout voir <ArrowRight /></Link>
          </div>
          {!scores ? <Loader /> : scores.length === 0 ? <Empty title="Aucun dossier en attente" /> : (
            <div className="table-wrap">
              <table className="table">
                <tbody>
                  {scores.slice(0, 6).map((c) => (
                    <tr key={c.candidature_id}>
                      <td><div className="name" style={{ fontWeight: 600 }}>{c.candidat_nom}</div><div className="muted small">{c.offre_titre}</div></td>
                      <td style={{ width: 170 }}><ScoreBar score={c.score} /></td>
                      <td style={{ width: 100 }}><NiveauBadge niveau={c.niveau} libelle={c.niveau_libelle} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-header">
            <h3>Offres les plus demandées</h3>
            <Link to="/annonces" className="btn btn-ghost btn-sm">Annonces <ArrowRight /></Link>
          </div>
          {s.top_offres.length === 0 ? <Empty title="Aucune offre" /> : (
            <div className="table-wrap">
              <table className="table">
                <tbody>
                  {s.top_offres.map((o) => (
                    <tr key={o.id_offre}>
                      <td><Link to={`/candidats?offre=${o.id_offre}`} style={{ fontWeight: 600 }}>{o.titre}</Link></td>
                      <td style={{ textAlign: 'right' }}><StatutBadge statut="plain" libelle={`${o.n} candidature(s)`} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
