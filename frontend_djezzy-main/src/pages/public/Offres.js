import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search, SearchX } from 'lucide-react';
import { Alert, Empty, Loader, useApi } from '../../components/ui';
import OffreCard from '../../components/OffreCard';

export function FiltresOffres({ q, setQ, region, setRegion, contrat, setContrat, regions }) {
  return (
    <div className="filters">
      <div className="input-icon">
        <Search />
        <input className="input" placeholder="Rechercher un poste ou une compétence…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <select className="select" value={region} onChange={(e) => setRegion(e.target.value)}>
        <option value="">Toutes les régions</option>
        {(regions || []).map((r) => <option key={r.id} value={r.id}>{r.libelle}</option>)}
      </select>
      <select className="select" value={contrat} onChange={(e) => setContrat(e.target.value)}>
        <option value="">Tous les contrats</option>
        <option value="cdi">CDI</option>
        <option value="cdd">CDD</option>
        <option value="stage">Stage</option>
        <option value="alternance">Alternance</option>
      </select>
    </div>
  );
}

export function filtrerOffres(offres, { q, region, contrat }) {
  const terme = q.trim().toLowerCase();
  return (offres || []).filter((o) =>
    (!region || String(o.region) === String(region))
    && (!contrat || o.type_contrat === contrat)
    && (!terme || [o.titre, o.description, o.departement_nom, ...(o.competences_detail || []).map((c) => c.nom)]
      .filter(Boolean).some((t) => t.toLowerCase().includes(terme)))
  );
}

export default function Offres() {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [region, setRegion] = useState('');
  const [contrat, setContrat] = useState('');
  const { data: offres, loading, error } = useApi('/offres/');
  const { data: regions } = useApi('/regions/');

  const liste = useMemo(() => filtrerOffres(offres, { q, region, contrat }), [offres, q, region, contrat]);

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <h1>Offres d'emploi</h1>
          <p>Rejoignez les équipes Djezzy : technique, systèmes d'information, marketing, finance et plus encore.</p>
          <div style={{ marginTop: 24 }}>
            <FiltresOffres {...{ q, setQ, region, setRegion, contrat, setContrat, regions }} />
          </div>
        </div>
      </div>
      <div className="container" style={{ padding: '28px 24px 0' }}>
        {loading && <Loader />}
        {error && <Alert>{error}</Alert>}
        {!loading && !error && (
          <>
            <p className="muted" style={{ marginBottom: 16 }}>{liste.length} offre(s)</p>
            {liste.length === 0 ? (
              <Empty icon={SearchX} title="Aucune offre ne correspond">Essayez d'élargir votre recherche.</Empty>
            ) : (
              <div className="grid grid-3">
                {liste.map((o) => (
                  <OffreCard
                    key={o.id_offre}
                    offre={o}
                    action={<Link to={`/offres/${o.id_offre}`} className="btn btn-secondary btn-sm">Voir l'offre <ArrowRight /></Link>}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
