# Djezzy Recrutement

Plateforme de recrutement : offres d'emploi, candidature en ligne, suivi des dossiers, entretiens,
et **scoring des candidatures par un modèle XGBoost** expliqué facteur par facteur.

- `backend-djezzy-main/` — API Django REST (JWT)
- `frontend_djezzy-main/` — application React

## Démarrage rapide

Prérequis : **Python 3.10+** et **Node.js 18+**.

**Windows** : double-cliquez sur `demarrer.bat`.
**macOS / Linux** : `./demarrer.sh`

Le script installe les dépendances (la première fois seulement), prépare la base de données
(`python manage.py init_projet`), puis lance le backend sur http://127.0.0.1:8000 et le frontend
sur http://localhost:3000.

### Comptes

- **Recruteurs** : tout compte administrateur (`admin`, `admin2@gmail.com`, `admin3@gmail.com`, ou un
  compte créé avec `python manage.py createsuperuser`) reçoit automatiquement un profil recruteur.
  Sans région, il voit et gère toutes les régions. Connexion avec le nom d'utilisateur ou l'e-mail,
  sur la page « Espace recruteur ».
- **Candidats** : inscription depuis le site.

Pour ajouter des données de démonstration (16 offres, 45 candidats, 124 candidatures ; mot de passe
`Djezzy@2025`) : `python manage.py init_projet --demo`. Comptes : `recruteur.nord@djezzy.dz` et
`candidat1` … `candidat45`.

### Lancement manuel

```bash
cd backend-djezzy-main
python -m venv venv && source venv/bin/activate   # Windows : venv\Scripts\activate
pip install -r requirements.txt
python manage.py init_projet
python manage.py runserver

# dans un second terminal
cd frontend_djezzy-main
npm install
npm start
```

PostgreSQL : copiez `.env.example` en `.env`, mettez `DB_ENGINE=postgresql` et vos identifiants
`DB_*`, puis installez `psycopg[binary]`. L'URL de l'API côté frontend se règle avec
`REACT_APP_API_URL` (défaut : `http://127.0.0.1:8000/api`).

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
