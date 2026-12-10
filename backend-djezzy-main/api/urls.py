from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("regions", views.RegionViewSet, basename="region")
router.register("competences", views.CompetenceViewSet, basename="competence")
router.register("domaines", views.DomaineViewSet, basename="domaine")
router.register("specialites", views.SpecialiteViewSet, basename="specialite")
router.register("langues", views.LangueViewSet, basename="langue")
router.register("departements", views.DepartementViewSet, basename="departement")
router.register("offres", views.OffreViewSet, basename="offre")
router.register("candidatures", views.CandidatureViewSet, basename="candidature")
router.register("entretiens", views.EntretienViewSet, basename="entretien")
router.register("formations", views.FormationViewSet, basename="formation")
router.register("experiences", views.ExperienceViewSet, basename="experience")
router.register("candidatlangues", views.CandidatLangueViewSet, basename="candidatlangue")

urlpatterns = [
    path("dashboard/", views.DashboardView.as_view(), name="dashboard"),
    path("", include(router.urls)),
]
