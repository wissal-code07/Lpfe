from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from api.models import Candidature, Offre
from api.permissions import IsAdmin, IsCandidat
from api.views import region_du_recruteur

from .features import profil_depuis_candidat, profil_depuis_offre
from .model import ScoringService

PREFETCH = (
    "candidat__competences", "candidat__experiences", "candidat__formations",
    "candidat__langues__langue", "candidat__specialite", "offre__competences",
)


def _candidatures_visibles(user):
    qs = Candidature.objects.select_related(
        "candidat__region", "offre__region", "offre__departement"
    ).prefetch_related(*PREFETCH)
    region = region_du_recruteur(user)
    if region is not None:
        qs = qs.filter(Q(offre__region=region) | Q(offre__region__isnull=True))
    return qs


def _resume(c, r, avec_facteurs=False):
    data = {
        "candidature_id": c.id,
        "candidat_id": c.candidat_id,
        "candidat_nom": f"{c.candidat.prenom} {c.candidat.nom}",
        "candidat_email": c.candidat.email,
        "profession": c.candidat.profession,
        "offre_id": c.offre_id,
        "offre_titre": c.offre.titre,
        "statut": c.statut,
        "statut_libelle": c.get_statut_display(),
        "date_postulation": c.date_postulation,
        "score": r["score"],
        "niveau": r["niveau"],
        "niveau_libelle": r["niveau_libelle"],
        "points_forts": r["points_forts"],
        "points_faibles": r["points_faibles"],
        "competences_communes": r["competences_communes"],
        "competences_manquantes": r["competences_manquantes"],
    }
    if avec_facteurs:
        data["facteurs"] = r["facteurs"]
        data["score_base"] = r["score_base"]
    return data


class ScoresCandidaturesView(APIView):
    """Scores de toutes les candidatures visibles (filtre ?offre=ID), triés du meilleur au moins bon."""

    permission_classes = [IsAdmin]

    def get(self, request):
        qs = _candidatures_visibles(request.user)
        if request.query_params.get("offre"):
            qs = qs.filter(offre_id=request.query_params["offre"])
        if request.query_params.get("statut"):
            qs = qs.filter(statut=request.query_params["statut"])
        candidatures = list(qs)
        resultats = ScoringService.get().scorer_candidatures(candidatures)
        data = [_resume(c, r) for c, r in zip(candidatures, resultats)]
        data.sort(key=lambda d: d["score"], reverse=True)
        for rang, d in enumerate(data, start=1):
            d["rang"] = rang
        return Response(data)


class ScoreCandidatureDetailView(APIView):
    """Score détaillé et expliqué d'une candidature."""

    permission_classes = [IsAdmin]

    def get(self, request, pk):
        c = get_object_or_404(_candidatures_visibles(request.user), pk=pk)
        r = ScoringService.get().scorer_candidatures([c])[0]
        return Response(_resume(c, r, avec_facteurs=True))


class RecommandationsView(APIView):
    """Offres actives classées selon leur adéquation avec le profil du candidat connecté."""

    permission_classes = [IsCandidat]

    def get(self, request):
        candidat = request.user.candidat
        offres = list(
            Offre.objects.filter(est_active=True)
            .select_related("region", "departement")
            .prefetch_related("competences")
        )
        profil = profil_depuis_candidat(candidat)
        resultats = ScoringService.get().scorer_paires([(profil, profil_depuis_offre(o)) for o in offres])
        data = [
            {
                "offre_id": o.id_offre,
                "score": r["score"],
                "niveau": r["niveau"],
                "niveau_libelle": r["niveau_libelle"],
                "competences_communes": r["competences_communes"],
                "competences_manquantes": r["competences_manquantes"],
                "points_forts": r["points_forts"],
                "points_faibles": r["points_faibles"],
            }
            for o, r in zip(offres, resultats)
        ]
        data.sort(key=lambda d: d["score"], reverse=True)
        return Response(data)


class ModeleView(APIView):
    """Informations sur le modèle : performances, importance des variables."""

    permission_classes = [IsAdmin]

    def get(self, request):
        return Response(ScoringService.get().metadata)


class EntrainerModeleView(APIView):
    """Réentraîne le modèle (source : auto, synthetique, mixte ou reel)."""

    permission_classes = [IsAdmin]

    def post(self, request):
        source = request.data.get("source", "auto")
        if source not in ("auto", "synthetique", "mixte", "reel"):
            return Response({"detail": "Source invalide."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            meta = ScoringService.get().entrainer(source=source)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(meta)
