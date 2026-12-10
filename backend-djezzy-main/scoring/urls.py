from django.urls import path

from . import views

urlpatterns = [
    path("candidatures/", views.ScoresCandidaturesView.as_view(), name="scores-candidatures"),
    path("candidatures/<int:pk>/", views.ScoreCandidatureDetailView.as_view(), name="score-candidature"),
    path("recommandations/", views.RecommandationsView.as_view(), name="recommandations"),
    path("modele/", views.ModeleView.as_view(), name="modele"),
    path("modele/entrainer/", views.EntrainerModeleView.as_view(), name="modele-entrainer"),
]
