from django.core.management.base import BaseCommand, CommandError

from scoring.model import ScoringService


class Command(BaseCommand):
    help = "Entraîne (ou réentraîne) le modèle XGBoost de scoring des candidatures."

    def add_arguments(self, parser):
        parser.add_argument(
            "--source",
            default="auto",
            choices=["auto", "synthetique", "mixte", "reel"],
            help="auto : décisions réelles + synthétiques s'il y a assez de décisions, sinon synthétiques.",
        )
        parser.add_argument("--n", type=int, default=4000, help="Nombre d'exemples synthétiques.")

    def handle(self, *args, **opts):
        service = ScoringService()
        try:
            meta = service.entrainer(source=opts["source"], n_synthetique=opts["n"])
        except ValueError as e:
            raise CommandError(str(e))
        ScoringService._instance = service
        m = meta["metriques"]
        self.stdout.write(self.style.SUCCESS(f"Modèle {meta['version']} entraîné ({meta['source']})"))
        self.stdout.write(
            f"  échantillons : {meta['n_echantillons']}  (décisions réelles : {meta['n_decisions_reelles']})"
        )
        self.stdout.write(
            f"  AUC {m['auc']:.3f} | précision {m['precision']:.3f} | rappel {m['recall']:.3f} | F1 {m['f1']:.3f}"
        )
        self.stdout.write("  Importance des variables :")
        for imp in meta["importance"]:
            self.stdout.write(f"    {imp['libelle']:<38} {imp['importance'] * 100:5.1f} %")
