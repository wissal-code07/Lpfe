import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Building2, CalendarDays, MapPin } from 'lucide-react';
import { formatDate } from './ui';
import { ScoreRing } from './Score';

export function OffreMeta({ offre }) {
  return (
    <div className="job-meta">
      {offre.region_nom && <span><MapPin />{offre.region_nom}</span>}
      {offre.departement_nom && <span><Building2 />{offre.departement_nom}</span>}
      <span><Briefcase />{offre.type_contrat_libelle}{offre.experience_min ? ` · ${offre.experience_min} an(s) d'exp.` : ' · Débutant accepté'}</span>
      <span><CalendarDays />{formatDate(offre.date_creation)}</span>
    </div>
  );
}

export default function OffreCard({ offre, score, action, lien }) {
  return (
    <div className="card card-hover job-card">
      <div className="row-between" style={{ alignItems: 'flex-start' }}>
        <div className="stack-sm" style={{ minWidth: 0 }}>
          <Link to={lien || `/offres/${offre.id_offre}`} className="job-title">{offre.titre}</Link>
          <OffreMeta offre={offre} />
        </div>
        {score && <ScoreRing score={score.score} size={48} />}
      </div>
      <p className="desc">{offre.description}</p>
      {offre.competences_detail?.length > 0 && (
        <div className="chips">
          {offre.competences_detail.slice(0, 5).map((c) => <span className="chip" key={c.id}>{c.nom}</span>)}
          {offre.competences_detail.length > 5 && <span className="chip">+{offre.competences_detail.length - 5}</span>}
        </div>
      )}
      <div className="job-foot">
        <span className="muted small">{offre.nb_candidatures} candidature(s)</span>
        {action}
      </div>
    </div>
  );
}
