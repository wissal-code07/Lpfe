import logging
from datetime import date, timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.db import IntegrityError, transaction
from django.db.models import Count, Q
from django.db.models.functions import TruncMonth
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    CandidatLangue,
    Candidature,
    Competence,
    Departement,
    Domaine,
    Entretien,
    Experience,
    Formation,
    Langue,
    Offre,
    Region,
    Specialite,
)
from .permissions import IsAdmin, IsAdminOrReadOnly, IsCandidat, est_candidat, est_recruteur
from .serializers import (
    CandidatLangueSerializer,
    CandidatureSerializer,
    CompetenceSerializer,
    DepartementSerializer,
    DomaineSerializer,
    EntretienSerializer,
    ExperienceSerializer,
    FormationSerializer,
    LangueSerializer,
    OffreSerializer,
    RegionSerializer,
    SpecialiteSerializer,
)

logger = logging.getLogger(__name__)


def envoyer_email(sujet, message, destinataire):
    """Envoie un e-mail sans faire échouer la requête si le serveur SMTP est indisponible."""
    if not destinataire:
        return
    try:
        send_mail(sujet, message, settings.DEFAULT_FROM_EMAIL, [destinataire], fail_silently=False)
    except Exception:  # pragma: no cover - dépend de la configuration SMTP
        logger.exception("Échec de l'envoi de l'e-mail à %s", destinataire)


def region_du_recruteur(user):
    """Région de l'admin connecté, ou None s'il voit toutes les régions."""
    admin = getattr(user, "admin", None)
    if user.is_superuser or admin is None:
        return None
    return admin.region


# ---------------------------------------------------------------------------
# Référentiels (lecture publique, écriture recruteurs)
# ---------------------------------------------------------------------------

class ReferentielViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None


class RegionViewSet(ReferentielViewSet):
    queryset = Region.objects.all().order_by("id")
    serializer_class = RegionSerializer


class CompetenceViewSet(ReferentielViewSet):
    queryset = Competence.objects.all().order_by("nom")
    serializer_class = CompetenceSerializer

    def get_permissions(self):
        # Les candidats peuvent ajouter une compétence absente du référentiel.
        if self.action == "create":
            return [permissions.IsAuthenticated()]
        return super().get_permissions()

    def create(self, request, *args, **kwargs):
        nom = (request.data.get("nom") or "").strip()
        if not nom:
            raise ValidationError({"nom": "Ce champ est obligatoire."})
        competence, created = Competence.objects.get_or_create(
            nom__iexact=nom, defaults={"nom": nom}
        )
        return Response(
            CompetenceSerializer(competence).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class DomaineViewSet(ReferentielViewSet):
    queryset = Domaine.objects.all().order_by("nom")
    serializer_class = DomaineSerializer


class SpecialiteViewSet(ReferentielViewSet):
    queryset = Specialite.objects.select_related("domaine").order_by("nom")
    serializer_class = SpecialiteSerializer


class LangueViewSet(ReferentielViewSet):
    queryset = Langue.objects.all().order_by("nom")
    serializer_class = LangueSerializer


class DepartementViewSet(ReferentielViewSet):
    queryset = Departement.objects.all().order_by("nom_departement")
    serializer_class = DepartementSerializer


# ---------------------------------------------------------------------------
# Offres d'emploi
# ---------------------------------------------------------------------------

class OffreViewSet(viewsets.ModelViewSet):
    serializer_class = OffreSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None

    def get_queryset(self):
        qs = (
            Offre.objects.select_related("region", "departement")
            .prefetch_related("competences")
            .annotate(nb_candidatures=Count("candidature"))
        )
        user = self.request.user
        if not est_recruteur(user):
            qs = qs.filter(est_active=True)
        else:
            region = region_du_recruteur(user)
            if region is not None and self.request.query_params.get("toutes") != "1":
                qs = qs.filter(Q(region=region) | Q(region__isnull=True))

        params = self.request.query_params
        if params.get("region"):
            qs = qs.filter(region_id=params["region"])
        if params.get("departement"):
            qs = qs.filter(departement_id=params["departement"])
        if params.get("type_contrat"):
            qs = qs.filter(type_contrat=params["type_contrat"])
        if params.get("q"):
            q = params["q"]
            qs = qs.filter(Q(titre__icontains=q) | Q(description__icontains=q))
        return qs

    def perform_create(self, serializer):
        admin = getattr(self.request.user, "admin", None)
        if admin is None:
            raise ValidationError(
                "Votre compte n'a pas de profil recruteur : créez-le dans l'administration Django."
            )
        region = serializer.validated_data.get("region") or admin.region
        serializer.save(admin=admin, region=region)

    @action(detail=True, methods=["get"], permission_classes=[IsAdmin])
    def candidatures(self, request, pk=None):
        offre = self.get_object()
        qs = offre.candidature_set.select_related("candidat__region", "offre__region")
        return Response(CandidatureSerializer(qs, many=True).data)


# ---------------------------------------------------------------------------
# Candidatures
# ---------------------------------------------------------------------------

class CandidatureViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """
    - Candidat : voit ses candidatures, postule, retire une candidature en attente.
    - Recruteur : voit les candidatures de sa région et change leur statut.
    """

    serializer_class = CandidatureSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        user = self.request.user
        qs = Candidature.objects.select_related("candidat__region", "offre__region")
        if est_recruteur(user):
            region = region_du_recruteur(user)
            if region is not None:
                qs = qs.filter(Q(offre__region=region) | Q(offre__region__isnull=True))
            params = self.request.query_params
            if params.get("offre"):
                qs = qs.filter(offre_id=params["offre"])
            if params.get("statut"):
                qs = qs.filter(statut=params["statut"])
            return qs
        if est_candidat(user):
            return qs.filter(candidat=user.candidat)
        return qs.none()

    def perform_create(self, serializer):
        if not est_candidat(self.request.user):
            raise ValidationError("Seuls les candidats peuvent postuler à une offre.")
        candidat = self.request.user.candidat
        offre = serializer.validated_data["offre"]
        if not offre.est_active:
            raise ValidationError("Cette offre n'est plus active.")
        if Candidature.objects.filter(candidat=candidat, offre=offre).exists():
            raise ValidationError("Vous avez déjà postulé à cette offre.")
        try:
            with transaction.atomic():
                serializer.save(candidat=candidat)
        except IntegrityError:
            raise ValidationError("Vous avez déjà postulé à cette offre.")

    def perform_destroy(self, instance):
        user = self.request.user
        if est_candidat(user) and instance.statut != "en_attente":
            raise ValidationError("Seule une candidature en attente peut être retirée.")
        instance.delete()

    @action(detail=True, methods=["patch"], permission_classes=[IsAdmin])
    def statut(self, request, pk=None):
        candidature = self.get_object()
        statut = request.data.get("statut")
        if statut not in dict(Candidature.STATUT_CHOICES):
            return Response({"detail": "Statut invalide."}, status=status.HTTP_400_BAD_REQUEST)

        candidature.statut = statut
        candidature.save(update_fields=["statut"])

        candidat = candidature.candidat
        if statut == "accepte":
            envoyer_email(
                "Votre candidature a été retenue",
                f"Bonjour {candidat.prenom},\n\nVotre candidature pour le poste « {candidature.offre.titre} » "
                "a été retenue. Nous vous contacterons prochainement pour planifier un entretien.\n\n"
                "L'équipe recrutement Djezzy",
                candidat.email,
            )
        elif statut == "refuse":
            envoyer_email(
                "Suite donnée à votre candidature",
                f"Bonjour {candidat.prenom},\n\nNous vous remercions pour votre candidature au poste "
                f"« {candidature.offre.titre} ». Nous ne pouvons malheureusement pas y donner une suite "
                "favorable.\n\nL'équipe recrutement Djezzy",
                candidat.email,
            )
        return Response(CandidatureSerializer(candidature).data)


# ---------------------------------------------------------------------------
# Entretiens
# ---------------------------------------------------------------------------

class EntretienViewSet(viewsets.ModelViewSet):
    serializer_class = EntretienSerializer
    pagination_class = None

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.IsAuthenticated()]
        return [IsAdmin()]

    def get_queryset(self):
        user = self.request.user
        qs = Entretien.objects.select_related("candidature__candidat", "candidature__offre")
        if est_recruteur(user):
            region = region_du_recruteur(user)
            if region is not None:
                qs = qs.filter(
                    Q(candidature__offre__region=region) | Q(candidature__offre__region__isnull=True)
                )
            return qs
        if est_candidat(user):
            return qs.filter(candidature__candidat=user.candidat)
        return qs.none()

    def perform_create(self, serializer):
        entretien = serializer.save()
        candidature = entretien.candidature
        if candidature.statut == "en_attente":
            candidature.statut = "accepte"
            candidature.save(update_fields=["statut"])
        candidat = candidature.candidat
        envoyer_email(
            "Invitation à un entretien",
            f"Bonjour {candidat.prenom},\n\nVous êtes invité(e) à un entretien "
            f"({entretien.get_type_entretien_display().lower()}) pour le poste « {candidature.offre.titre} » "
            f"le {entretien.date_entretien:%d/%m/%Y} à {entretien.heure_entretien:%H:%M}.\n\n"
            "L'équipe recrutement Djezzy",
            candidat.email,
        )


# ---------------------------------------------------------------------------
# Parcours du candidat connecté (formations, expériences, langues)
# ---------------------------------------------------------------------------

class ParcoursCandidatViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCandidat]
    pagination_class = None
    model = None

    def get_queryset(self):
        return self.model.objects.filter(candidat=self.request.user.candidat)

    def perform_create(self, serializer):
        serializer.save(candidat=self.request.user.candidat)


class FormationViewSet(ParcoursCandidatViewSet):
    model = Formation
    serializer_class = FormationSerializer


class ExperienceViewSet(ParcoursCandidatViewSet):
    model = Experience
    serializer_class = ExperienceSerializer


class CandidatLangueViewSet(ParcoursCandidatViewSet):
    model = CandidatLangue
    serializer_class = CandidatLangueSerializer

    def create(self, request, *args, **kwargs):
        # Accepte {"langue_nom": "Anglais"} : la langue est créée si besoin.
        data = request.data.copy()
        nom = (data.get("langue_nom") or "").strip()
        if not data.get("langue") and nom:
            langue = Langue.objects.filter(nom__iexact=nom).first() or Langue.objects.create(nom=nom.capitalize())
            data["langue"] = langue.pk
        langue_id = data.get("langue")
        if langue_id and CandidatLangue.objects.filter(candidat=request.user.candidat, langue_id=langue_id).exists():
            raise ValidationError("Cette langue figure déjà dans votre profil.")
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------------------
# Tableau de bord
# ---------------------------------------------------------------------------

class DashboardView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        region = region_du_recruteur(request.user)
        offres = Offre.objects.all()
        candidatures = Candidature.objects.all()
        entretiens = Entretien.objects.all()
        if region is not None:
            offres = offres.filter(Q(region=region) | Q(region__isnull=True))
            candidatures = candidatures.filter(Q(offre__region=region) | Q(offre__region__isnull=True))
            entretiens = entretiens.filter(
                Q(candidature__offre__region=region) | Q(candidature__offre__region__isnull=True)
            )

        par_statut = dict(candidatures.values_list("statut").annotate(n=Count("id")))
        total = candidatures.count()
        decidees = par_statut.get("accepte", 0) + par_statut.get("refuse", 0)

        debut = (date.today().replace(day=1) - timedelta(days=150)).replace(day=1)
        par_mois = (
            candidatures.filter(date_postulation__gte=debut)
            .annotate(mois=TruncMonth("date_postulation"))
            .values("mois")
            .annotate(n=Count("id"))
            .order_by("mois")
        )

        top_offres = (
            offres.annotate(n=Count("candidature"))
            .order_by("-n")
            .values("id_offre", "titre", "n")[:5]
        )

        par_departement = (
            offres.values("departement__nom_departement")
            .annotate(n=Count("id_offre"))
            .order_by("-n")
        )

        return Response(
            {
                "offres_actives": offres.filter(est_active=True).count(),
                "offres_total": offres.count(),
                "candidatures_total": total,
                "candidatures_par_statut": {
                    code: par_statut.get(code, 0) for code, _ in Candidature.STATUT_CHOICES
                },
                "taux_acceptation": round(100 * par_statut.get("accepte", 0) / decidees, 1) if decidees else None,
                "entretiens_a_venir": entretiens.filter(
                    etat="programme", date_entretien__gte=date.today()
                ).count(),
                "candidatures_par_mois": [
                    {"mois": p["mois"].strftime("%Y-%m"), "n": p["n"]} for p in par_mois if p["mois"]
                ],
                "top_offres": list(top_offres),
                "offres_par_departement": [
                    {"departement": p["departement__nom_departement"] or "Non renseigné", "n": p["n"]}
                    for p in par_departement
                ],
            }
        )
