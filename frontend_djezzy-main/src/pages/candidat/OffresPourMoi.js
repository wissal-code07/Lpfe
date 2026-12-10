import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ListFilter, SearchX, Send, Sparkles } from 'lucide-react';
import api, { messageErreur } from '../../api/client';
import { Alert, Empty, Loader, Modal, PageHeader, useApi, useToast } from '../../components/ui';
import OffreCard, { OffreMeta } from '../../components/OffreCard';
import { CompetencesMatch, NiveauBadge, Raisons, ScoreRing } from '../../components/Score';
import { FiltresOffres, filtrerOffres } from '../public/Offres';

export default function OffresPourMoi() {
  const notify = useToast();
  const { data: offres, setData: setOffres, loading, error } = useApi('/offres/');
  const { data: recos, loading: loadingRecos } = useApi('/scoring/recommandations/');
  const { data: regions } = useApi('/regions/');
  const [mode, setMode] = useState('reco');
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('');
  const [contrat, setContrat] = useState('');
  const [selection, setSelection] = useState(null);
  const [envoi, setEnvoi] = useState(null);

  const scores = useMemo(() => Object.fromEntries((recos || []).map((r) => [r.offre_id, r])), [recos]);

  const liste = useMemo(() => {
    const filtrees = filtrerOffres(offres, { q, region, contrat });
    if (mode === 'reco') return [...filtrees].sort((a, b) => (scores[b.id_offre]?.score || 0) - (scores[a.id_offre]?.score || 0));
    return filtrees;
  }, [offres, q, region, contrat, mode, scores]);

  const postuler = async (offre) => {
    setEnvoi(offre.id_offre);
    try {
      await api.post('/candidatures/', { offre: offre.id_offre });
      setOffres((os) => os.map((o) => (o.id_offre === offre.id_offre ? { ...o, a_postule: true, nb_candidatures: o.nb_candidatures + 1 } : o)));
      setSelection((s) => (s && s.id_offre === offre.id_offre ? { ...s, a_postule: true } : s));
      notify(`Candidature envoyée pour « ${offre.titre} ».`);
    } catch (e) {
      notify(messageErreur(e), 'error');
    } finally {
      setEnvoi(null);
    }
  };

  const bouton = (o) => o.a_postule
    ? <span className="badge badge-accepte">Candidature envoyée</span>
    : <button className="btn btn-primary btn-sm" disabled={envoi === o.id_offre} onClick={() => postuler(o)}><Send /> Postuler</button>;

  const meilleur = recos?.[0];
  const sel = selection && scores[selection.id_offre];

  return (
    <div className="page">
      <PageHeader title="Offres pour moi" subtitle="Les offres sont classées selon votre score d'adéquation calculé par notre modèle XGBoost.">
        <div className="segmented">
          <button className={mode === 'reco' ? 'active' : ''} onClick={() => setMode('reco')}><Sparkles /> Recommandées</button>
          <button className={mode === 'all' ? 'active' : ''} onClick={() => setMode('all')}><ListFilter /> Plus récentes</button>
        </div>
      </PageHeader>

      {meilleur && meilleur.score < 35 && (
        <div style={{ marginBottom: 16 }}>
          <Alert type="info">
            Vos scores sont encore modestes. <Link to="/profile-candidat" style={{ fontWeight: 600, textDecoration: 'underline' }}>Complétez votre profil</Link> (compétences, expériences, formation) pour obtenir des recommandations plus précises.
          </Alert>
        </div>
      )}

      <div style={{ marginBottom: 20 }}>
        <FiltresOffres {...{ q, setQ, region, setRegion, contrat, setContrat, regions }} />
      </div>

      {(loading || loadingRecos) && <Loader label="Calcul de vos recommandations…" />}
      {error && <Alert>{error}</Alert>}
      {!loading && !loadingRecos && !error && (
        liste.length === 0 ? (
          <Empty icon={SearchX} title="Aucune offre trouvée">Modifiez vos filtres de recherche.</Empty>
        ) : (
          <div className="grid grid-3">
            {liste.map((o) => (
              <div key={o.id_offre} onClick={(e) => { if (!e.target.closest('button,a')) setSelection(o); }} style={{ cursor: 'pointer' }}>
                <OffreCard offre={o} score={scores[o.id_offre]} lien={`/offres/${o.id_offre}`} action={bouton(o)} />
              </div>
            ))}
          </div>
        )
      )}

      {selection && (
        <Modal large title={selection.titre} onClose={() => setSelection(null)}
          footer={<>
            <button className="btn btn-secondary" onClick={() => setSelection(null)}>Fermer</button>
            {selection.a_postule
              ? <span className="btn btn-secondary" style={{ cursor: 'default' }}><CheckCircle2 color="#079455" /> Déjà postulé</span>
              : <button className="btn btn-primary" disabled={envoi === selection.id_offre} onClick={() => postuler(selection)}><Send /> Postuler</button>}
          </>}>
          <div className="stack" style={{ gap: 20 }}>
            <OffreMeta offre={selection} />
            {sel && (
              <div className="card card-body row" style={{ gap: 20, alignItems: 'center', background: 'var(--gray-25)' }}>
                <ScoreRing score={sel.score} size={96} stroke={8} large label="adéquation" />
                <div className="stack-sm" style={{ flex: 1 }}>
                  <div className="row"><b>Votre adéquation avec ce poste</b><NiveauBadge niveau={sel.niveau} libelle={sel.niveau_libelle} /></div>
                  <Raisons points_forts={sel.points_forts} points_faibles={sel.points_faibles} />
                </div>
              </div>
            )}
            {sel && (
              <div>
                <div className="section-title">Compétences demandées</div>
                <CompetencesMatch communes={sel.competences_communes} manquantes={sel.competences_manquantes} />
                {sel.competences_manquantes.length > 0 && (
                  <p className="muted small" style={{ marginTop: 8 }}>Les compétences en pointillé ne figurent pas dans votre profil : ajoutez-les si vous les maîtrisez.</p>
                )}
              </div>
            )}
            <div>
              <div className="section-title">Description</div>
              <p style={{ whiteSpace: 'pre-line', color: 'var(--gray-700)' }}>{selection.description}</p>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
