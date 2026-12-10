import React, { useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, MapPin, Video, XCircle } from 'lucide-react';
import api, { messageErreur } from '../../api/client';
import { Alert, Empty, Loader, PageHeader, StatCard, StatutBadge, formatDate, useApi, useToast } from '../../components/ui';

export default function Entretiens() {
  const notify = useToast();
  const { data, setData, loading, error } = useApi('/entretiens/');
  const [filtre, setFiltre] = useState('programme');

  const liste = useMemo(() => (data || []).filter((e) => !filtre || e.etat === filtre), [data, filtre]);
  const aujourdhui = new Date().toISOString().slice(0, 10);

  const changerEtat = async (e, etat) => {
    try {
      const { data: maj } = await api.patch(`/entretiens/${e.id_entretien}/`, { etat });
      setData(data.map((x) => (x.id_entretien === e.id_entretien ? maj : x)));
      notify(etat === 'complete' ? 'Entretien marqué comme terminé.' : 'Entretien annulé.');
    } catch (err) { notify(messageErreur(err), 'error'); }
  };

  const n = (etat) => (data || []).filter((e) => e.etat === etat).length;

  return (
    <div className="page">
      <PageHeader title="Entretiens" subtitle="Planifiez les entretiens depuis la page Candidats, puis suivez-les ici." />
      {loading && <Loader />}
      {error && <Alert>{error}</Alert>}
      {data && (
        <>
          <div className="grid grid-3" style={{ marginBottom: 20 }}>
            <StatCard label="Programmés" value={n('programme')} icon={CalendarCheck} />
            <StatCard label="Terminés" value={n('complete')} icon={CheckCircle2} />
            <StatCard label="Annulés" value={n('annule')} icon={XCircle} />
          </div>
          <div className="segmented" style={{ marginBottom: 16 }}>
            {[['programme', 'Programmés'], ['complete', 'Terminés'], ['annule', 'Annulés'], ['', 'Tous']].map(([v, l]) => (
              <button key={v} className={filtre === v ? 'active' : ''} onClick={() => setFiltre(v)}>{l}</button>
            ))}
          </div>
          <div className="card">
            {liste.length === 0 ? (
              <Empty icon={CalendarCheck} title="Aucun entretien">Depuis la page Candidats, sélectionnez un dossier puis « Entretien ».</Empty>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Date</th><th>Candidat</th><th>Poste</th><th>Format</th><th>État</th><th /></tr></thead>
                  <tbody>
                    {liste.map((e) => (
                      <tr key={e.id_entretien}>
                        <td className="nowrap">
                          <b>{formatDate(e.date_entretien)}</b> <span className="muted">· {e.heure_entretien?.slice(0, 5)}</span>
                          {e.date_entretien === aujourdhui && <span className="badge badge-bon plain" style={{ marginLeft: 8 }}>Aujourd'hui</span>}
                        </td>
                        <td><div style={{ fontWeight: 600 }}>{e.candidat_nom}</div><div className="muted small">{e.candidat_email}</div></td>
                        <td>{e.offre_titre}</td>
                        <td className="nowrap"><span className="row" style={{ gap: 6 }}>{e.type_entretien === 'video' ? <Video size={15} /> : <MapPin size={15} />}{e.type_libelle}</span></td>
                        <td><StatutBadge statut={e.etat} libelle={e.etat_libelle} /></td>
                        <td className="nowrap" style={{ textAlign: 'right' }}>
                          {e.etat === 'programme' && (
                            <>
                              <button className="btn btn-ghost btn-sm" onClick={() => changerEtat(e, 'complete')}><CheckCircle2 /> Terminé</button>
                              <button className="btn btn-ghost btn-sm" onClick={() => changerEtat(e, 'annule')}><XCircle /> Annuler</button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
