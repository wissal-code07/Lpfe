"""Modèle XGBoost de scoring des candidatures.

Le modèle estime la probabilité qu'une candidature soit retenue pour une offre,
à partir de l'adéquation entre le profil du candidat et les exigences du poste.

Fonctionnement :
- Entraînement : sur les décisions réelles des recruteurs (candidatures acceptées /
  refusées) dès qu'il y en a assez, complétées par des données synthétiques
  générées à partir de règles métier ; sinon uniquement sur les données synthétiques.
- Contraintes de monotonie : plus de compétences, d'expérience ou un meilleur
  diplôme ne peuvent jamais faire baisser le score (scores cohérents et explicables).
- Explications : contributions SHAP natives de XGBoost (pred_contribs) pour chaque
  facteur, converties en points de score.
"""
import json
import logging
import math
import random
import threading
from datetime import datetime

import numpy as np
import xgboost as xgb
from django.conf import settings
from sklearn.metrics import (
    accuracy_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split

from .features import (
    FEATURE_LABELS,
    FEATURE_NAMES,
    MONOTONE_CONSTRAINTS,
    ProfilCandidat,
    ProfilOffre,
    calculer_features,
    formater_valeur,
    normaliser,
    profil_depuis_candidat,
    profil_depuis_offre,
)
from .referentiel import FAMILLES_METIERS, LANGUES, REGIONS

logger = logging.getLogger(__name__)

MIN_DECISIONS_REELLES = 30
SEUIL_DECISION = 0.5
NIVEAUX_SCORE = [(75, "excellent", "Excellent"), (55, "bon", "Bon"), (35, "moyen", "Moyen"), (0, "faible", "Faible")]

PARAMS = dict(
    n_estimators=400,
    max_depth=4,
    learning_rate=0.05,
    subsample=0.9,
    colsample_bytree=0.9,
    min_child_weight=3,
    reg_lambda=1.0,
    objective="binary:logistic",
    eval_metric="logloss",
    early_stopping_rounds=30,
    monotone_constraints=MONOTONE_CONSTRAINTS,
    tree_method="hist",
)


def niveau_score(score):
    for seuil, code, libelle in NIVEAUX_SCORE:
        if score >= seuil:
            return code, libelle
    return "faible", "Faible"


def _sigmoid(x):
    return 1.0 / (1.0 + math.exp(-x))


# ---------------------------------------------------------------------------
# Données synthétiques
# ---------------------------------------------------------------------------

def _logit_reference(x):
    """Règle métier de référence utilisée pour étiqueter les données synthétiques."""
    v = dict(zip(FEATURE_NAMES, x))
    taux = 0.5 if math.isnan(v["taux_competences"]) else v["taux_competences"]
    pertinence = 0.3 if math.isnan(v["pertinence_parcours"]) else v["pertinence_parcours"]
    region = 0.5 if math.isnan(v["meme_region"]) else v["meme_region"]
    return (
        -4.3
        + 3.2 * taux
        + 0.2 * min(v["nb_competences_communes"], 6)
        + 0.35 * max(min(v["ecart_experience"], 4), -4)
        + 0.45 * v["niveau_etudes"]
        + 2.0 * pertinence
        + 0.2 * max(v["niveau_langue_max"] - 3, 0)
        + 0.15 * min(v["nb_langues"], 3)
        + 0.5 * region
        + 0.8 * v["completude_profil"]
    )


def generer_donnees_synthetiques(n=4000, seed=42):
    rng = random.Random(seed)
    familles = list(FAMILLES_METIERS)
    X, y = [], []
    for _ in range(n):
        f_offre = rng.choice(familles)
        fam = FAMILLES_METIERS[f_offre]
        offre = ProfilOffre(
            competences={normaliser(c) for c in rng.sample(fam["competences"], rng.randint(3, min(6, len(fam["competences"]))))},
            experience_min=rng.choice([0, 0, 1, 2, 3, 5]),
            region=rng.choice(REGIONS),
            titre=f"{rng.choice(fam['titres'])} {fam['departement']}",
        )

        f_cand = f_offre if rng.random() < 0.55 else rng.choice(familles)
        fam_c = FAMILLES_METIERS[f_cand]
        comps = set(rng.sample(fam_c["competences"], rng.randint(1, min(7, len(fam_c["competences"])))))
        autres = [c for f in familles for c in FAMILLES_METIERS[f]["competences"]]
        comps |= set(rng.sample(autres, rng.randint(0, 3)))

        langues = {"arabe": rng.randint(4, 6)}
        if rng.random() < 0.9:
            langues["français"] = rng.randint(2, 6)
        if rng.random() < 0.55:
            langues["anglais"] = rng.randint(1, 6)
        if rng.random() < 0.15:
            langues[normaliser(rng.choice(LANGUES))] = rng.randint(2, 6)

        annees = max(0.0, rng.gammavariate(1.6, 2.2) - 0.5)
        postes = rng.sample(fam_c["titres"], 1) if annees > 0.3 else []
        cand = ProfilCandidat(
            competences={normaliser(c) for c in comps},
            annees_experience=annees,
            niveau_etudes=rng.choices([0, 1, 2, 3, 4], weights=[3, 15, 37, 40, 5])[0],
            langues=langues,
            region=offre.region if rng.random() < 0.45 else rng.choice(REGIONS + [None]),
            texte=" ".join([rng.choice(fam_c["titres"])] + postes + [fam_c["departement"]] if rng.random() < 0.85 else postes),
            completude=min(1.0, max(0.25, rng.betavariate(5, 2))),
        )
        x, _ = calculer_features(cand, offre)
        p = _sigmoid(_logit_reference(x) + rng.gauss(0, 0.9))
        X.append(x)
        y.append(1 if rng.random() < p else 0)
    return np.array(X, dtype=float), np.array(y, dtype=int)


def donnees_reelles():
    """Décisions réelles des recruteurs : acceptée = 1, refusée = 0."""
    from api.models import Candidature

    qs = Candidature.objects.filter(statut__in=["accepte", "refuse"]).select_related(
        "candidat__region", "offre__region", "offre__departement"
    )
    X, y = [], []
    for c in qs:
        x, _ = calculer_features(profil_depuis_candidat(c.candidat), profil_depuis_offre(c.offre))
        X.append(x)
        y.append(1 if c.statut == "accepte" else 0)
    return np.array(X, dtype=float).reshape(-1, len(FEATURE_NAMES)), np.array(y, dtype=int)


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class ScoringService:
    _instance = None
    _lock = threading.Lock()

    def __init__(self):
        self.dossier = settings.SCORING_MODEL_DIR
        self.chemin_modele = self.dossier / "model.json"
        self.chemin_meta = self.dossier / "metadata.json"
        self.booster = None
        self.metadata = None

    @classmethod
    def get(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = cls()
                cls._instance.charger()
            return cls._instance

    # -- persistance ---------------------------------------------------------
    def charger(self):
        if self.chemin_modele.exists() and self.chemin_meta.exists():
            meta = json.loads(self.chemin_meta.read_text(encoding="utf-8"))
            if meta.get("features") == FEATURE_NAMES:
                booster = xgb.Booster()
                booster.load_model(str(self.chemin_modele))
                self.booster, self.metadata = booster, meta
                return
            logger.warning("Modèle obsolète (features différentes) : réentraînement.")
        self.entrainer(source="auto")

    # -- entraînement --------------------------------------------------------
    def entrainer(self, source="auto", n_synthetique=4000, seed=42):
        X_syn, y_syn = generer_donnees_synthetiques(n_synthetique, seed)
        try:
            X_reel, y_reel = donnees_reelles()
        except Exception:  # base non migrée (ex. premier lancement)
            X_reel, y_reel = np.empty((0, len(FEATURE_NAMES))), np.empty(0, dtype=int)

        assez_de_reel = len(y_reel) >= MIN_DECISIONS_REELLES and len(set(y_reel.tolist())) == 2
        if source == "auto":
            source = "mixte" if assez_de_reel else "synthetique"
        if source in ("reel", "mixte") and not assez_de_reel:
            raise ValueError(
                f"Pas assez de décisions réelles : {len(y_reel)} candidatures acceptées/refusées "
                f"(minimum {MIN_DECISIONS_REELLES}, avec au moins une de chaque)."
            )

        if source == "synthetique":
            X, y, w = X_syn, y_syn, np.ones(len(y_syn))
        elif source == "reel":
            X, y, w = X_reel, y_reel, np.ones(len(y_reel))
        else:  # mixte : les décisions réelles pèsent davantage
            poids_reel = max(1.0, 0.5 * len(y_syn) / len(y_reel))
            X = np.vstack([X_syn, X_reel])
            y = np.concatenate([y_syn, y_reel])
            w = np.concatenate([np.ones(len(y_syn)), np.full(len(y_reel), poids_reel)])

        X_tr, X_te, y_tr, y_te, w_tr, _ = train_test_split(
            X, y, w, test_size=0.2, random_state=seed, stratify=y
        )
        X_fit, X_val, y_fit, y_val, w_fit, _ = train_test_split(
            X_tr, y_tr, w_tr, test_size=0.15, random_state=seed, stratify=y_tr
        )
        clf = xgb.XGBClassifier(**PARAMS, random_state=seed)
        clf.fit(X_fit, y_fit, sample_weight=w_fit, eval_set=[(X_val, y_val)], verbose=False)

        proba = clf.predict_proba(X_te)[:, 1]
        pred = (proba >= SEUIL_DECISION).astype(int)
        tn, fp, fn, tp = confusion_matrix(y_te, pred, labels=[0, 1]).ravel()
        metriques = {
            "auc": round(float(roc_auc_score(y_te, proba)), 4),
            "accuracy": round(float(accuracy_score(y_te, pred)), 4),
            "precision": round(float(precision_score(y_te, pred, zero_division=0)), 4),
            "recall": round(float(recall_score(y_te, pred, zero_division=0)), 4),
            "f1": round(float(f1_score(y_te, pred, zero_division=0)), 4),
            "brier": round(float(brier_score_loss(y_te, proba)), 4),
            "matrice_confusion": {"vp": int(tp), "fp": int(fp), "vn": int(tn), "fn": int(fn)},
        }
        # Évaluation sur les seules décisions réelles, si disponibles
        if len(y_reel) >= 10 and len(set(y_reel.tolist())) == 2:
            p_reel = clf.predict_proba(X_reel)[:, 1]
            metriques["auc_decisions_reelles"] = round(float(roc_auc_score(y_reel, p_reel)), 4)

        booster = clf.get_booster()
        gains = booster.get_score(importance_type="total_gain")
        total = sum(gains.values()) or 1.0
        importance = sorted(
            (
                {
                    "feature": nom,
                    "libelle": FEATURE_LABELS[nom],
                    "importance": round(gains.get(f"f{i}", 0.0) / total, 4),
                }
                for i, nom in enumerate(FEATURE_NAMES)
            ),
            key=lambda d: d["importance"],
            reverse=True,
        )

        self.dossier.mkdir(parents=True, exist_ok=True)
        booster.save_model(str(self.chemin_modele))
        meta = {
            "version": datetime.now().strftime("%Y%m%d-%H%M%S"),
            "entraine_le": datetime.now().isoformat(timespec="seconds"),
            "source": source,
            "n_echantillons": int(len(y)),
            "n_decisions_reelles": int(len(y_reel)),
            "taux_positifs": round(float(y.mean()), 4),
            "n_arbres": int(clf.best_iteration + 1) if clf.best_iteration is not None else PARAMS["n_estimators"],
            "parametres": {k: v for k, v in PARAMS.items() if k != "monotone_constraints"},
            "features": FEATURE_NAMES,
            "metriques": metriques,
            "importance": importance,
            "seuil_decision": SEUIL_DECISION,
            "min_decisions_reelles": MIN_DECISIONS_REELLES,
        }
        self.chemin_meta.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
        self.booster, self.metadata = booster, meta
        return meta

    # -- prédiction ----------------------------------------------------------
    def _predire(self, X):
        dm = xgb.DMatrix(np.array(X, dtype=float), feature_names=None)
        if self.booster.feature_names:
            dm.feature_names = self.booster.feature_names
        it = (0, self.metadata.get("n_arbres", 0)) if self.metadata.get("n_arbres") else (0, 0)
        proba = self.booster.predict(dm, iteration_range=it)
        contribs = self.booster.predict(dm, pred_contribs=True, iteration_range=it)
        return proba, contribs

    def scorer_paires(self, paires):
        """paires : liste de (ProfilCandidat, ProfilOffre). Retourne une liste de résultats."""
        if not paires:
            return []
        lignes = [calculer_features(c, o) for c, o in paires]
        proba, contribs = self._predire([x for x, _ in lignes])
        resultats = []
        for (x, details), p, contrib, (_, offre) in zip(lignes, proba, contribs, paires):
            logit_total = float(contrib.sum())
            facteurs = []
            for i, nom in enumerate(FEATURE_NAMES):
                c = float(contrib[i])
                # Variation du score (en points) si ce facteur était neutre
                points = 100 * (_sigmoid(logit_total) - _sigmoid(logit_total - c))
                facteurs.append(
                    {
                        "feature": nom,
                        "libelle": FEATURE_LABELS[nom],
                        "valeur": None if math.isnan(x[i]) else x[i],
                        "valeur_affichee": formater_valeur(nom, x[i], offre),
                        "contribution": round(c, 4),
                        "points": round(points, 1),
                    }
                )
            facteurs.sort(key=lambda f: abs(f["points"]), reverse=True)
            score = round(float(p) * 100, 1)
            code, libelle = niveau_score(score)
            resultats.append(
                {
                    "score": score,
                    "niveau": code,
                    "niveau_libelle": libelle,
                    "score_base": round(100 * _sigmoid(float(contrib[-1])), 1),
                    "facteurs": facteurs,
                    "points_forts": [f for f in facteurs if f["points"] > 0.5][:3],
                    "points_faibles": [f for f in facteurs if f["points"] < -0.5][:3],
                    **details,
                }
            )
        return resultats

    def scorer_candidatures(self, candidatures):
        paires = [(profil_depuis_candidat(c.candidat), profil_depuis_offre(c.offre)) for c in candidatures]
        return self.scorer_paires(paires)

