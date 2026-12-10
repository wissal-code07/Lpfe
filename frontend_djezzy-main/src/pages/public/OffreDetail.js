import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Send } from 'lucide-react';
import api, { messageErreur } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { Alert, Loader, useApi, useToast } from '../../components/ui';
import { OffreMeta } from '../../components/OffreCard';

export default function OffreDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const notify = useToast();
  const { data: offre, setData, loading, error } = useApi(`/offres/${id}/`);
  const [envoi, setEnvoi] = useState(false);

  const postuler = async () => {
    if (!user) return navigate('/connexion', { state: { from: { pathname: `/offres/${id}` } } });
    setEnvoi(true);
    try {
      await api.post('/candidatures/', { offre: offre.id_offre });
      setData({ ...offre, a_postule: true });
      notify('Candidature envoyée. Bonne chance !');
    } catch (e) {
      notify(messageErreur(e), 'error');
    } finally {
      setEnvoi(false);
    }
  };

  if (loading) return <Loader />;
  if (error) return <div className="container" style={{ paddingTop: 32 }}><Alert>{error}</Alert></div>;

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <Link to="/offres-emploi" className="btn btn-ghost btn-sm" style={{ marginLeft: -12, marginBottom: 12 }}><ArrowLeft /> Toutes les offres</Link>
          <div className="row-between wrap">
            <div className="stack-sm">
              <h1>{offre.titre}</h1>
              <OffreMeta offre={offre} />
            </div>
            {user?.role !== 'admin' && (
              offre.a_postule ? (
                <span className="btn btn-secondary" style={{ cursor: 'default' }}><CheckCircle2 color="#079455" /> Déjà postulé</span>
              ) : (
                <button className="btn btn-primary btn-lg" onClick={postuler} disabled={envoi}><Send /> Postuler</button>
              )
            )}
          </div>
        </div>
      </div>
      <div className="container" style={{ padding: '32px 24px' }}>
        <div className="grid" style={{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr)', gap: 24 }}>
          <div className="card card-body">
            <h3 style={{ marginBottom: 12 }}>Description du poste</h3>
            <p style={{ whiteSpace: 'pre-line', color: 'var(--gray-700)', fontSize: 15 }}>{offre.description}</p>
          </div>
          <div className="stack">
            <div className="card card-body">
              <div className="section-title">Compétences recherchées</div>
              <div className="chips">
                {offre.competences_detail.length ? offre.competences_detail.map((c) => <span className="chip" key={c.id}>{c.nom}</span>) : <span className="muted">Non précisées</span>}
              </div>
            </div>
            <div className="card card-body">
              <dl className="kv">
                <dt>Contrat</dt><dd>{offre.type_contrat_libelle}</dd>
                <dt>Expérience</dt><dd>{offre.experience_min ? `${offre.experience_min} an(s) minimum` : 'Débutant accepté'}</dd>
                <dt>Région</dt><dd>{offre.region_nom || '—'}</dd>
                <dt>Département</dt><dd>{offre.departement_nom || '—'}</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
