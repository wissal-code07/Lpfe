"""Remplit la base avec des données de démonstration réalistes.

    python manage.py seed_demo

Crée : régions, départements, compétences, langues, 3 recruteurs (un par région),
des offres, ~45 candidats avec leur parcours et des candidatures, dont une partie
déjà acceptées / refusées (utilisées pour entraîner le modèle XGBoost sur des
décisions « réelles »).
"""
import math
import random
from datetime import date, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction

from api.models import (
    CandidatLangue,
    Candidature,
    Competence,
    Departement,
    Experience,
    Formation,
    Langue,
    Offre,
    Region,
)
from scoring.features import calculer_features, profil_depuis_candidat, profil_depuis_offre
from scoring.model import _logit_reference
from scoring.referentiel import FAMILLES_METIERS
from users.models import Admin, Candidat, User

MOT_DE_PASSE = "Djezzy@2025"

PRENOMS_H = ["Amine", "Yacine", "Karim", "Sofiane", "Mehdi", "Walid", "Riad", "Nassim", "Bilal", "Hichem",
             "Anis", "Fares", "Oussama", "Ilyes", "Rafik"]
PRENOMS_F = ["Wissal", "Amina", "Sara", "Lina", "Meriem", "Nesrine", "Imane", "Yasmine", "Rania", "Kenza",
             "Asma", "Lydia", "Chaima", "Selma", "Ines"]
NOMS = ["Benali", "Haddad", "Mansouri", "Boudiaf", "Cherif", "Kaci", "Belkacem", "Saadi", "Brahimi",
        "Ziani", "Hamidi", "Meziane", "Toumi", "Rahmani", "Bouzid", "Ferhat", "Larbi", "Djebbar"]
ETABLISSEMENTS = ["USTHB", "École nationale polytechnique", "Université d'Oran 1", "Université de Constantine 1",
                  "ESI Alger", "INTTIC Oran", "Université de Béjaïa", "ENSSEA", "HEC Alger"]
ENTREPRISES = ["Sonatrach", "Algérie Télécom", "Mobilis", "Ooredoo", "Cevital", "Condor", "Yassir",
               "Banque BNA", "Huawei Algérie", "Ericsson"]

DESCRIPTIONS_OFFRE = {
    "reseau": "Vous participerez au déploiement et à l'optimisation de notre réseau mobile et fixe, "
              "au suivi de la qualité de service et à l'intégration des nouvelles technologies.",
    "dev": "Vous concevrez et développerez les applications web et mobiles destinées à nos clients, "
           "en lien avec les équipes produit et design.",
    "data": "Vous exploiterez les données clients et réseau pour construire des modèles prédictifs "
            "et des tableaux de bord d'aide à la décision.",
    "securite": "Vous assurerez la surveillance et la protection de notre système d'information "
                "et participerez à la réponse aux incidents.",
    "marketing": "Vous piloterez les campagnes digitales et le lancement de nouvelles offres auprès "
                 "de nos clients particuliers.",
    "finance": "Vous contribuerez au pilotage financier : budget, reporting mensuel et analyse des écarts.",
    "rh": "Vous accompagnerez les managers dans leurs recrutements et le développement des talents.",
    "commercial": "Vous développerez le portefeuille clients et garantirez une expérience client de qualité.",
}


class Command(BaseCommand):
    help = "Crée des données de démonstration (offres, candidats, candidatures)."

    def add_arguments(self, parser):
        parser.add_argument("--candidats", type=int, default=45)
        parser.add_argument("--seed", type=int, default=7)

    @transaction.atomic
    def handle(self, *args, **opts):
        rng = random.Random(opts["seed"])

        regions = {}
        for code in ("nord", "est", "ouest"):
            regions[code], _ = Region.objects.get_or_create(nom=code)

        departements = {}
        for fam in FAMILLES_METIERS.values():
            nom = fam["departement"]
            departements[nom] = (
                Departement.objects.filter(nom_departement=nom).first()
                or Departement.objects.create(nom_departement=nom)
            )

        def competence(nom):
            return Competence.objects.filter(nom__iexact=nom).first() or Competence.objects.create(nom=nom)

        for fam in FAMILLES_METIERS.values():
            for c in fam["competences"]:
                competence(c)
        langues = {}
        for nom in ("Arabe", "Français", "Anglais", "Tamazight"):
            langues[nom] = Langue.objects.filter(nom__iexact=nom).first() or Langue.objects.create(nom=nom)

        # Recruteurs
        admins = {}
        for code, (prenom, nom) in {"nord": ("Nadia", "Belkacem"), "est": ("Samir", "Bouchareb"),
                                    "ouest": ("Leila", "Benamar")}.items():
            email = f"recruteur.{code}@djezzy.dz"
            user = User.objects.filter(email=email).first()
            if user is None:
                user = User.objects.create_user(
                    username=email, email=email, password=MOT_DE_PASSE, first_name=prenom,
                    last_name=nom, role=User.ROLE_ADMIN, is_staff=True, is_admin=True,
                )
            admin = Admin.objects.filter(user=user).first() or Admin(user=user)
            if admin.region_id is None:  # profil créé automatiquement : on le complète
                admin.email_admin, admin.nom_admin, admin.prenom = email, nom, prenom
                admin.adresse, admin.region = "Alger", regions[code]
                admin.telephone = "0770" + str(rng.randint(100000, 999999))
                admin.save()
            admins[code] = admin

        # Offres
        offres = []
        if not Offre.objects.filter(admin__in=admins.values()).exists():
            for famille, fam in FAMILLES_METIERS.items():
                for titre in fam["titres"][:2]:
                    code = rng.choice(list(regions))
                    o = Offre.objects.create(
                        titre=titre,
                        description=DESCRIPTIONS_OFFRE[famille],
                        type_contrat=rng.choice(["cdi", "cdi", "cdd", "stage"]),
                        experience_min=rng.choice([0, 1, 2, 3, 5]),
                        admin=admins[code],
                        region=regions[code],
                        departement=departements[fam["departement"]],
                    )
                    o.competences.set([competence(c) for c in rng.sample(fam["competences"], rng.randint(3, 5))])
                    offres.append((famille, o))
        else:
            self.stdout.write("Offres de démonstration déjà présentes.")

        # Candidats
        nouveaux = []
        familles = list(FAMILLES_METIERS)
        for i in range(opts["candidats"]):
            username = f"candidat{i + 1}"
            if User.objects.filter(username=username).exists():
                continue
            femme = rng.random() < 0.5
            prenom = rng.choice(PRENOMS_F if femme else PRENOMS_H)
            nom = rng.choice(NOMS)
            famille = rng.choice(familles)
            fam = FAMILLES_METIERS[famille]
            email = f"{username}@exemple.dz"
            user = User.objects.create_user(
                username=username, email=email, password=MOT_DE_PASSE,
                first_name=prenom, last_name=nom, role=User.ROLE_CANDIDAT,
            )
            c = Candidat.objects.create(
                user=user, email=email, nom=nom, prenom=prenom, sexe="femme" if femme else "homme",
                date_naissance=date(rng.randint(1985, 2002), rng.randint(1, 12), rng.randint(1, 28)),
                telephone="0" + rng.choice(["5", "6", "7"]) + str(rng.randint(10000000, 99999999)),
                profession=rng.choice(fam["titres"]),
                description=f"Profil orienté {fam['departement'].lower()}, motivé(e) et rigoureux(se)."
                if rng.random() < 0.8 else "",
                region=regions[rng.choice(list(regions))],
            )
            comps = rng.sample(fam["competences"], rng.randint(2, min(6, len(fam["competences"]))))
            autres = [x for f in familles for x in FAMILLES_METIERS[f]["competences"]]
            comps += rng.sample(autres, rng.randint(0, 2))
            c.competences.set([competence(x) for x in set(comps)])

            niveau = rng.choices(["bac", "licence", "master", "doctorat"], weights=[10, 40, 45, 5])[0]
            debut = date(rng.randint(2008, 2019), 9, 15)
            Formation.objects.create(
                candidat=c, titre=f"{dict(Formation.NIVEAU_CHOICES)[niveau].split(' /')[0]} — {fam['departement']}",
                etablissement=rng.choice(ETABLISSEMENTS), niveau=niveau,
                date_debut=debut, date_fin=debut + timedelta(days=365 * rng.randint(2, 5)),
            )
            curseur = date.today() - timedelta(days=int(365 * max(0, rng.gammavariate(1.6, 2.2))))
            while curseur < date.today() - timedelta(days=120) and rng.random() < 0.8:
                fin = min(date.today(), curseur + timedelta(days=rng.randint(200, 1400)))
                Experience.objects.create(
                    candidat=c, entreprise=rng.choice(ENTREPRISES),
                    poste=rng.choice(fam["titres"] if rng.random() < 0.8 else FAMILLES_METIERS[rng.choice(familles)]["titres"]),
                    date_debut=curseur, date_fin=None if fin >= date.today() else fin,
                )
                curseur = fin + timedelta(days=rng.randint(10, 90))
            CandidatLangue.objects.create(candidat=c, langue=langues["Arabe"], niveau="C2")
            CandidatLangue.objects.create(candidat=c, langue=langues["Français"], niveau=rng.choice(["B1", "B2", "C1", "C2"]))
            if rng.random() < 0.6:
                CandidatLangue.objects.create(candidat=c, langue=langues["Anglais"], niveau=rng.choice(["A2", "B1", "B2", "C1"]))
            nouveaux.append((famille, c))

        # Candidatures : chaque candidat postule à 2-4 offres, plutôt dans sa famille de métier
        toutes_offres = offres or [(None, o) for o in Offre.objects.all()]
        n_cand = 0
        for famille, c in nouveaux:
            proches = [o for f, o in toutes_offres if f == famille]
            choix = set(rng.sample(proches, min(len(proches), rng.randint(1, 2))))
            choix |= set(rng.sample([o for _, o in toutes_offres], rng.randint(1, 2)))
            for o in choix:
                cand, created = Candidature.objects.get_or_create(candidat=c, offre=o)
                if not created:
                    continue
                n_cand += 1
                Candidature.objects.filter(pk=cand.pk).update(
                    date_postulation=date.today() - timedelta(days=rng.randint(0, 150))
                )
                # ~65 % déjà traitées par un recruteur, selon l'adéquation réelle du profil
                if rng.random() < 0.65:
                    x, _ = calculer_features(profil_depuis_candidat(c), profil_depuis_offre(o))
                    p = 1 / (1 + math.exp(-(_logit_reference(x) + rng.gauss(0, 0.9))))
                    cand.statut = "accepte" if rng.random() < p else "refuse"
                    cand.save(update_fields=["statut"])

        self.stdout.write(self.style.SUCCESS(
            f"Démo prête : {len(offres)} offres, {len(nouveaux)} candidats, {n_cand} candidatures."
        ))
        self.stdout.write(f"Recruteurs : recruteur.nord@djezzy.dz, recruteur.est@djezzy.dz, "
                          f"recruteur.ouest@djezzy.dz — mot de passe : {MOT_DE_PASSE}")
        self.stdout.write(f"Candidats : candidat1 … candidat{opts['candidats']} — mot de passe : {MOT_DE_PASSE}")
