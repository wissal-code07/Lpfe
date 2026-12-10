# Djezzy Recrutement

Plateforme de recrutement : offres d'emploi, candidature en ligne, suivi des dossiers, entretiens,
et **scoring des candidatures par un modèle XGBoost** expliqué facteur par facteur.

- `backend-djezzy-main/` — API Django REST (JWT)
- `frontend_djezzy-main/` — application React

## Démarrage rapide

### Backend

```bash
cd backend-djezzy-main
python -m venv venv && source venv/bin/activate   # Windows : venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # optionnel : SQLite est utilisé par défaut
python manage.py migrate
python manage.py seed_demo      # optionnel : données de démonstration
python manage.py train_scoring_model
python manage.py runserver
```

Comptes créés par `seed_demo` (mot de passe `Djezzy@2025`) :

| Espace | Identifiant |
|---|---|
| Recruteur | `recruteur.nord@djezzy.dz`, `recruteur.est@djezzy.dz`, `recruteur.ouest@djezzy.dz` |
| Candidat | `candidat1` … `candidat45` |

Pour créer un recruteur à la main : `python manage.py createsuperuser`, puis dans `/admin/`,
ajoutez-lui un profil **Admin** avec sa région.

PostgreSQL : définissez `DB_ENGINE=postgresql` et les variables `DB_*` dans `.env`
(et installez `psycopg[binary]`).

### Frontend

```bash
cd frontend_djezzy-main
npm install
npm start                       # http://localhost:3000
```

L'URL de l'API se règle avec `REACT_APP_API_URL` (défaut : `http://127.0.0.1:8000/api`).

## Le modèle XGBoost

Le modèle estime, pour chaque candidature, la **probabilité qu'elle soit retenue** (score de 0 à 100).

**Variables utilisées** (`scoring/features.py`) : part des compétences requises maîtrisées,
nombre de compétences en commun, années d'expérience (périodes qui se chevauchent fusionnées), écart
avec l'expérience demandée, niveau d'études, pertinence du parcours (mots-clés du poste retrouvés
dans les postes, formations et profession), langues, même région, complétude du profil.
**L'âge et le sexe ne sont pas utilisés.**

**Entraînement** (`scoring/model.py`) :
- Tant qu'il y a moins de 30 décisions réelles (candidatures acceptées ou refusées), le modèle
  apprend sur 4 000 exemples synthétiques générés à partir de règles métier.
- Au-delà, il combine décisions réelles (pondérées plus fort) et données synthétiques.
  Réentraînez-le depuis la page **Modèle XGBoost** ou avec `python manage.py train_scoring_model`.
- Contraintes de monotonie : une compétence, un diplôme ou une année d'expérience de plus ne peut
  jamais faire baisser le score.
- Arrêt anticipé (early stopping) sur un jeu de validation ; évaluation sur un jeu de test séparé
  (AUC, précision, rappel, F1, Brier, matrice de confusion).

**Explications** : contributions SHAP natives de XGBoost (`pred_contribs`), converties en points
de score, affichées pour chaque candidat.

### API de scoring

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/scoring/candidatures/?offre=ID` | Candidatures classées par score |
| GET | `/api/scoring/candidatures/<id>/` | Score détaillé et expliqué |
| GET | `/api/scoring/recommandations/` | Offres classées pour le candidat connecté |
| GET | `/api/scoring/modele/` | Métriques et importance des variables |
| POST | `/api/scoring/modele/entrainer/` | Réentraînement (`source` : auto, synthetique, mixte, reel) |

## Tests

```bash
cd backend-djezzy-main && python manage.py test api
```
