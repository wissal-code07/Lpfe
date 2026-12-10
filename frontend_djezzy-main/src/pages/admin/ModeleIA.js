import React, { useState } from 'react';
import { BrainCircuit, Database, RefreshCw, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import api, { messageErreur } from '../../api/client';
import { Alert, Loader, PageHeader, useApi, useToast } from '../../components/ui';

const SOURCES = {
  synthetique: 'Données synthétiques (règles métier)',
  mixte: 'Décisions réelles + données synthétiques',
  reel: 'Décisions réelles uniquement',
};

const pct = (v) => (v == null ? '—' : `${(v * 100).toFixed(1)} %`);

export default function ModeleIA() {
  const notify = useToast();
  const { data: m, setData, loading, error } = useApi('/scoring/modele/');
  const [source, setSource] = useState('auto');
  const [enCours, setEnCours] = useState(false);

  const entrainer = async () => {
    setEnCours(true);
    try {
      const { data } = await api.post('/scoring/modele/entrainer/', { source });
      setData(data);
      notify(`Modèle réentraîné (AUC ${data.metriques.auc.toFixed(3)}).`);
    } catch (e) {
      notify(messageErreur(e), 'error');
    } finally {
      setEnCours(false);
    }
  };

  if (loading) return <div className="page"><Loader /></div>;
  if (error) return <div className="page"><Alert>{error}</Alert></div>;

  const mt = m.metriques;
  const mc = mt.matrice_confusion;
  const maxImp = Math.max(...m.importance.map((i) => i.importance), 0.01);
  const peutReel = m.n_decisions_reelles >= m.min_decisions_reelles;

  return (
    <div className="page">
      <PageHeader title="Modèle XGBoost" subtitle="Comment le score d'adéquation est calculé, et quelle est sa fiabilité.">
        <select className="select" style={{ width: 'auto' }} value={source} onChange={(e) => setSource(e.target.value)}>
          <option value="auto">Source automatique</option>
          <option value="synthetique">Synthétique uniquement</option>
          <option value="mixte" disabled={!peutReel}>Réelles + synthétiques</option>
          <option value="reel" disabled={!peutReel}>Réelles uniquement</option>
        </select>
        <button className="btn btn-primary" onClick={entrainer} disabled={enCours}>
          <RefreshCw className={enCours ? 'spin' : ''} style={enCours ? { animation: 'spin 1s linear infinite' } : undefined} />
          {enCours ? 'Entraînement…' : 'Réentraîner'}
        </button>
      </PageHeader>

      <div className="stack" style={{ gap: 20 }}>
        <div className="grid grid-4">
          <div className="metric"><div className="k">AUC (ROC)</div><div className="v">{mt.auc.toFixed(3)}</div><div className="d">Capacité à bien classer les dossiers</div></div>
          <div className="metric"><div className="k">Précision</div><div className="v">{pct(mt.precision)}</div><div className="d">Dossiers prédits « retenus » qui l'étaient</div></div>
          <div className="metric"><div className="k">Rappel</div><div className="v">{pct(mt.recall)}</div><div className="d">Bons dossiers correctement repérés</div></div>
          <div className="metric"><div className="k">F1-score</div><div className="v">{mt.f1.toFixed(3)}</div><div className="d">Équilibre précision / rappel</div></div>
        </div>

        <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)', gap: 20 }}>
          <div className="card">
            <div className="card-header"><h3 className="row" style={{ gap: 8 }}><SlidersHorizontal size={18} color="var(--primary)" />Importance des variables</h3><span className="muted small">gain total XGBoost</span></div>
            <div className="card-body">
              {m.importance.map((i) => (
                <div className="importance-row" key={i.feature}>
                  <span>{i.libelle}</span>
                  <div className="track"><span style={{ width: `${(i.importance / maxImp) * 100}%` }} /></div>
                  <strong>{(i.importance * 100).toFixed(1)} %</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="stack">
            <div className="card">
              <div className="card-header"><h3>Matrice de confusion</h3><span className="muted small">jeu de test</span></div>
              <div className="card-body">
                <div className="confusion">
                  <span />
                  <span className="lbl">Prédit retenu</span>
                  <span className="lbl">Prédit non retenu</span>
                  <span className="lbl">Réellement retenu</span>
                  <div className="cell ok">{mc.vp}</div>
                  <div className="cell ko">{mc.fn}</div>
                  <span className="lbl">Réellement non retenu</span>
                  <div className="cell ko">{mc.fp}</div>
                  <div className="cell ok">{mc.vn}</div>
                </div>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><h3 className="row" style={{ gap: 8 }}><Database size={18} color="var(--primary)" />Entraînement</h3></div>
              <div className="card-body">
                <dl className="kv" style={{ gridTemplateColumns: '150px 1fr' }}>
                  <dt>Version</dt><dd>{m.version}</dd>
                  <dt>Entraîné le</dt><dd>{new Date(m.entraine_le).toLocaleString('fr-FR')}</dd>
                  <dt>Source</dt><dd>{SOURCES[m.source] || m.source}</dd>
                  <dt>Échantillons</dt><dd>{m.n_echantillons.toLocaleString('fr-FR')}</dd>
                  <dt>Décisions réelles</dt><dd>{m.n_decisions_reelles} {!peutReel && <span className="muted small">(min. {m.min_decisions_reelles} pour les utiliser)</span>}</dd>
                  {mt.auc_decisions_reelles != null && (<><dt>AUC sur décisions réelles</dt><dd>{mt.auc_decisions_reelles.toFixed(3)}</dd></>)}
                  <dt>Arbres</dt><dd>{m.n_arbres} (profondeur max {m.parametres.max_depth})</dd>
                  <dt>Brier score</dt><dd>{mt.brier.toFixed(3)} <span className="muted small">(calibration, plus bas = mieux)</span></dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-3">
          <div className="card feature">
            <div className="icon"><BrainCircuit /></div>
            <h3>Ce que fait le modèle</h3>
            <p>Il estime la probabilité qu'une candidature soit retenue, à partir de l'adéquation entre le profil et le poste : compétences, expérience, diplôme, parcours, langues, région et complétude du profil.</p>
          </div>
          <div className="card feature">
            <div className="icon"><SlidersHorizontal /></div>
            <h3>Des scores cohérents et expliqués</h3>
            <p>Des contraintes de monotonie garantissent qu'une compétence ou une année d'expérience en plus ne fait jamais baisser le score. Chaque score est décomposé facteur par facteur (valeurs SHAP).</p>
          </div>
          <div className="card feature">
            <div className="icon"><ShieldCheck /></div>
            <h3>Équité et apprentissage continu</h3>
            <p>L'âge et le sexe ne sont pas utilisés. Dès que {m.min_decisions_reelles} décisions réelles sont disponibles, le modèle apprend aussi de vos choix de recrutement : pensez à le réentraîner régulièrement.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
