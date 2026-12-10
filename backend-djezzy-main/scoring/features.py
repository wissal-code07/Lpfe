"""Construction des variables (features) utilisées par le modèle XGBoost.

Le même code sert à l'entraînement (données synthétiques ou réelles) et à la
prédiction, ce qui garantit que le modèle voit toujours des données cohérentes.

Choix volontaires : l'âge, le sexe et toute autre donnée personnelle sensible
ne sont PAS utilisés, pour éviter un scoring discriminatoire.
"""
from __future__ import annotations

import math
import re
import unicodedata
from dataclasses import dataclass, field
from datetime import date

# (code, libellé affiché, sens attendu de l'effet : +1 croissant, 0 libre)
FEATURES = [
    ("taux_competences", "Compétences requises maîtrisées", 1),
    ("nb_competences_communes", "Compétences en commun", 1),
    ("annees_experience", "Années d'expérience", 0),
    ("ecart_experience", "Expérience vs. minimum demandé", 1),
    ("niveau_etudes", "Niveau d'études", 1),
    ("pertinence_parcours", "Pertinence du parcours", 1),
    ("niveau_langue_max", "Meilleur niveau de langue", 1),
    ("nb_langues", "Langues parlées", 1),
    ("meme_region", "Même région que le poste", 1),
    ("completude_profil", "Profil complété", 1),
]
FEATURE_NAMES = [f[0] for f in FEATURES]
FEATURE_LABELS = {f[0]: f[1] for f in FEATURES}
MONOTONE_CONSTRAINTS = tuple(f[2] for f in FEATURES)

NIVEAUX_ETUDES = {"formation": 1, "bac": 1, "licence": 2, "master": 3, "doctorat": 4}
NIVEAUX_ETUDES_LIBELLES = {0: "Non renseigné", 1: "Bac / formation", 2: "Licence", 3: "Master / Ingénieur", 4: "Doctorat"}
NIVEAUX_LANGUE = {"A1": 1, "A2": 2, "B1": 3, "B2": 4, "C1": 5, "C2": 6}
NIVEAUX_LANGUE_LIBELLES = {0: "Aucune", 1: "A1", 2: "A2", 3: "B1", 4: "B2", 5: "C1", 6: "C2"}

_MOTS_VIDES = {
    "les", "des", "une", "pour", "avec", "dans", "sur", "par", "aux", "est", "son", "ses", "nous",
    "vous", "qui", "que", "and", "the", "for", "poste", "profil", "travail", "equipe", "chez",
    "djezzy", "plus", "tres", "bonne", "bonnes", "etre", "avoir", "votre", "notre", "leur",
}


def normaliser(texte):
    texte = unicodedata.normalize("NFKD", (texte or "").lower())
    return "".join(c for c in texte if not unicodedata.combining(c))


def tokens(texte):
    resultat = set()
    for mot in re.findall(r"[a-z0-9+#]+", normaliser(texte)):
        if len(mot) < 2 or mot in _MOTS_VIDES:
            continue
        if len(mot) > 4 and mot.endswith("s"):
            mot = mot[:-1]
        resultat.add(mot)
    return resultat


@dataclass
class ProfilCandidat:
    competences: set = field(default_factory=set)       # noms normalisés
    annees_experience: float = 0.0
    niveau_etudes: int = 0
    langues: dict = field(default_factory=dict)         # nom -> niveau 1..6
    region: str | None = None
    texte: str = ""                                     # profession, postes, formations…
    completude: float = 0.0


@dataclass
class ProfilOffre:
    competences: set = field(default_factory=set)
    experience_min: int = 0
    region: str | None = None
    titre: str = ""
    libelles: dict = field(default_factory=dict)        # nom normalisé -> nom affiché


def calculer_features(candidat: ProfilCandidat, offre: ProfilOffre):
    """Retourne (vecteur de features, détails lisibles pour l'interface)."""
    communes = candidat.competences & offre.competences
    manquantes = offre.competences - candidat.competences
    taux = len(communes) / len(offre.competences) if offre.competences else math.nan

    # Pertinence du parcours : part des mots-clés du poste (titre + compétences)
    # retrouvés dans le parcours du candidat (profession, postes, formations).
    tokens_offre = tokens(offre.titre)
    for c in offre.competences:
        tokens_offre |= tokens(c)
    tokens_candidat = tokens(candidat.texte)
    pertinence = len(tokens_offre & tokens_candidat) / len(tokens_offre) if tokens_offre else math.nan

    if candidat.region and offre.region:
        meme_region = 1.0 if candidat.region == offre.region else 0.0
    else:
        meme_region = math.nan

    vecteur = {
        "taux_competences": taux,
        "nb_competences_communes": float(len(communes)),
        "annees_experience": round(candidat.annees_experience, 2),
        "ecart_experience": round(candidat.annees_experience - offre.experience_min, 2),
        "niveau_etudes": float(candidat.niveau_etudes),
        "pertinence_parcours": pertinence,
        "niveau_langue_max": float(max(candidat.langues.values(), default=0)),
        "nb_langues": float(len(candidat.langues)),
        "meme_region": meme_region,
        "completude_profil": round(candidat.completude, 2),
    }
    nom = lambda n: offre.libelles.get(n, n)  # noqa: E731
    details = {
        "competences_communes": sorted(nom(n) for n in communes),
        "competences_manquantes": sorted(nom(n) for n in manquantes),
    }
    return [vecteur[n] for n in FEATURE_NAMES], details


def formater_valeur(nom, valeur, offre: ProfilOffre | None = None):
    """Valeur lisible d'une feature pour l'interface."""
    if valeur is None or (isinstance(valeur, float) and math.isnan(valeur)):
        return "Non renseigné"
    if nom == "taux_competences":
        return f"{round(valeur * 100)} %"
    if nom in ("pertinence_parcours", "completude_profil"):
        return f"{round(valeur * 100)} %"
    if nom == "annees_experience":
        return f"{valeur:.1f} an(s)".replace(".0 ", " ")
    if nom == "ecart_experience":
        demande = f" (minimum demandé : {offre.experience_min} an(s))" if offre else ""
        signe = "+" if valeur >= 0 else ""
        return f"{signe}{valeur:.1f} an(s){demande}".replace(".0 ", " ")
    if nom == "niveau_etudes":
        return NIVEAUX_ETUDES_LIBELLES.get(int(valeur), str(valeur))
    if nom == "niveau_langue_max":
        return NIVEAUX_LANGUE_LIBELLES.get(int(valeur), str(valeur))
    if nom == "meme_region":
        return "Oui" if valeur >= 0.5 else "Non"
    return f"{int(valeur)}"


# ---------------------------------------------------------------------------
# Extraction depuis la base de données
# ---------------------------------------------------------------------------

def _duree_annees(debut, fin):
    fin = fin or date.today()
    if not debut or fin < debut:
        return 0.0
    return (fin - debut).days / 365.25


def _annees_experience(experiences):
    """Somme des périodes d'expérience en fusionnant les chevauchements."""
    periodes = sorted(
        (e.date_debut, e.date_fin or date.today()) for e in experiences if e.date_debut
    )
    total, courant = 0.0, None
    for debut, fin in periodes:
        if courant and debut <= courant[1]:
            courant = (courant[0], max(courant[1], fin))
        else:
            if courant:
                total += _duree_annees(*courant)
            courant = (debut, fin)
    if courant:
        total += _duree_annees(*courant)
    return total


def profil_depuis_candidat(candidat):
    competences = {normaliser(c.nom).strip() for c in candidat.competences.all()}
    experiences = list(candidat.experiences.all())
    formations = list(candidat.formations.all())
    langues = {
        cl.langue.nom.lower(): NIVEAUX_LANGUE.get(cl.niveau, 0)
        for cl in candidat.langues.select_related("langue").all()
    }
    niveau = max((NIVEAUX_ETUDES.get(f.niveau, 0) for f in formations), default=0)
    texte = " ".join(
        [candidat.profession or "", candidat.description or ""]
        + [e.poste for e in experiences]
        + [f.titre for f in formations]
        + [s.nom for s in candidat.specialite.all()]
    )
    elements = [
        bool(candidat.profession), bool(candidat.description), bool(candidat.region_id),
        bool(competences), bool(experiences), bool(formations), bool(langues),
        bool(candidat.telephone),
    ]
    return ProfilCandidat(
        competences=competences,
        annees_experience=_annees_experience(experiences),
        niveau_etudes=niveau,
        langues=langues,
        region=candidat.region.nom if candidat.region_id else None,
        texte=texte,
        completude=sum(elements) / len(elements),
    )


def profil_depuis_offre(offre):
    libelles = {normaliser(c.nom).strip(): c.nom for c in offre.competences.all()}
    return ProfilOffre(
        competences=set(libelles),
        libelles=libelles,
        experience_min=offre.experience_min or 0,
        region=offre.region.nom if offre.region_id else None,
        titre=f"{offre.titre} {offre.departement.nom_departement if offre.departement_id else ''}",
    )
