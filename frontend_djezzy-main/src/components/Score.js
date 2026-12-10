import React from 'react';
import { CircleCheck, CircleMinus, Check, X } from 'lucide-react';

/** Couleur associée à un niveau de score XGBoost. */
export const couleurScore = (score) =>
  score >= 75 ? '#079455' : score >= 55 ? '#1570ef' : score >= 35 ? '#f79009' : '#e2001a';

export function ScoreRing({ score, size = 44, stroke = 4, large = false, label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, score || 0));
  return (
    <div className={`score-ring ${large ? 'lg' : ''}`} style={{ width: size, height: size }} title={`Score d'adéquation : ${v} / 100`}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#efeff1" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={couleurScore(v)} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)}
          style={{ transition: 'stroke-dashoffset .6s ease' }}
        />
      </svg>
      <div className="value">
        <div>
          <strong>{Math.round(v)}</strong>
          {large && <span>{label || 'sur 100'}</span>}
        </div>
      </div>
    </div>
  );
}

export const ScoreBar = ({ score }) => (
  <div className="score-pill" title={`Score d'adéquation : ${score} / 100`}>
    <div className="track"><div className="fill" style={{ width: `${score}%`, background: couleurScore(score) }} /></div>
    <strong>{Math.round(score)}</strong>
  </div>
);

export const NiveauBadge = ({ niveau, libelle }) => <span className={`badge badge-${niveau}`}>{libelle}</span>;

/** Contribution de chaque facteur au score (valeurs SHAP converties en points). */
export function FactorList({ facteurs }) {
  const max = Math.max(5, ...facteurs.map((f) => Math.abs(f.points)));
  return (
    <div>
      {facteurs.map((f) => {
        const largeur = (Math.abs(f.points) / max) * 50;
        const cls = f.points > 0.5 ? 'pts-pos' : f.points < -0.5 ? 'pts-neg' : 'pts-zero';
        return (
          <div className="factor" key={f.feature}>
            <div>
              <div className="label">{f.libelle}</div>
              <div className="val">{f.valeur_affichee}</div>
            </div>
            <div className="bar" aria-hidden="true">
              <span className={f.points >= 0 ? 'pos' : 'neg'} style={{ width: `${largeur}%` }} />
            </div>
            <div className={`pts ${cls}`}>{f.points > 0 ? '+' : ''}{f.points.toFixed(1)}</div>
          </div>
        );
      })}
    </div>
  );
}

export function Raisons({ points_forts = [], points_faibles = [] }) {
  if (!points_forts.length && !points_faibles.length) return null;
  return (
    <div className="stack-sm">
      {points_forts.map((f) => (
        <div className="reason pos" key={`p-${f.feature}`}><CircleCheck /><span><b>{f.libelle}</b> — {f.valeur_affichee}</span></div>
      ))}
      {points_faibles.map((f) => (
        <div className="reason neg" key={`n-${f.feature}`}><CircleMinus /><span><b>{f.libelle}</b> — {f.valeur_affichee}</span></div>
      ))}
    </div>
  );
}

export function CompetencesMatch({ communes = [], manquantes = [] }) {
  if (!communes.length && !manquantes.length) {
    return <p className="muted small">Aucune compétence requise pour ce poste.</p>;
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  return (
    <div className="chips">
      {communes.map((c) => <span className="chip chip-ok" key={c}><Check />{cap(c)}</span>)}
      {manquantes.map((c) => <span className="chip chip-missing" key={c}><X />{cap(c)}</span>)}
    </div>
  );
}
