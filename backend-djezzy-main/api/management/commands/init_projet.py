"""Prépare le projet pour qu'il fonctionne dès le premier lancement.

    python manage.py init_projet          # sans risque, peut être relancée
    python manage.py init_projet --demo   # + données de démonstration

- applique les migrations ;
- crée les régions, départements, compétences et langues de référence (sans rien supprimer) ;
- donne un profil recruteur à chaque compte administrateur qui n'en a pas ;
- entraîne le modèle XGBoost s'il est absent.
"""
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db.models import Q

from api.models import Competence, Departement, Langue, Region
from scoring.referentiel import FAMILLES_METIERS
from users.models import User
from users.services import assurer_profil_admin


class Command(BaseCommand):
    help = "Initialise la base (migrations, référentiels, profils recruteurs, modèle IA)."

    def add_arguments(self, parser):
        parser.add_argument("--demo", action="store_true", help="Ajoute aussi les données de démonstration.")

    def handle(self, *args, **opts):
        call_command("migrate", interactive=False, verbosity=0)
        self.stdout.write("✔ Base de données à jour")

        for code in ("nord", "est", "ouest"):
            Region.objects.get_or_create(nom=code)

        noms_dep = {f["departement"] for f in FAMILLES_METIERS.values()}
        for nom in sorted(noms_dep):
            if not Departement.objects.filter(nom_departement__iexact=nom).exists():
                Departement.objects.create(nom_departement=nom)

        for fam in FAMILLES_METIERS.values():
            for nom in fam["competences"]:
                if not Competence.objects.filter(nom__iexact=nom).exists():
                    Competence.objects.create(nom=nom)

        for nom in ("Arabe", "Français", "Anglais", "Tamazight"):
            if not Langue.objects.filter(nom__iexact=nom).exists():
                Langue.objects.create(nom=nom)
        self.stdout.write(
            f"✔ Référentiels : {Region.objects.count()} régions, {Departement.objects.count()} départements, "
            f"{Competence.objects.count()} compétences, {Langue.objects.count()} langues"
        )

        recruteurs = User.objects.filter(Q(is_staff=True) | Q(is_superuser=True) | Q(role="admin"))
        for user in recruteurs:
            assurer_profil_admin(user)
        self.stdout.write(f"✔ Comptes recruteurs prêts : {', '.join(u.email for u in recruteurs) or 'aucun'}")
        if not recruteurs.exists():
            self.stdout.write(self.style.WARNING(
                "  Aucun recruteur : créez-en un avec « python manage.py createsuperuser »."
            ))

        if opts["demo"]:
            call_command("seed_demo")

        from scoring.model import ScoringService

        meta = ScoringService.get().metadata
        self.stdout.write(f"✔ Modèle XGBoost prêt (version {meta['version']}, AUC {meta['metriques']['auc']:.3f})")
        self.stdout.write(self.style.SUCCESS("Projet prêt."))
