from django.contrib import admin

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

admin.site.site_header = "Djezzy Recrutement — Administration"
admin.site.site_title = "Djezzy Recrutement"

for modele in (Region, Competence, Domaine, Specialite, Langue, Departement):
    admin.site.register(modele)


@admin.register(Offre)
class OffreAdmin(admin.ModelAdmin):
    list_display = ("titre", "region", "departement", "type_contrat", "est_active", "date_creation")
    list_filter = ("est_active", "region", "departement", "type_contrat")
    search_fields = ("titre", "description")
    filter_horizontal = ("competences",)


@admin.register(Candidature)
class CandidatureAdmin(admin.ModelAdmin):
    list_display = ("candidat", "offre", "statut", "date_postulation")
    list_filter = ("statut", "offre__region")


@admin.register(Entretien)
class EntretienAdmin(admin.ModelAdmin):
    list_display = ("candidature", "date_entretien", "heure_entretien", "type_entretien", "etat")
    list_filter = ("etat", "type_entretien")


admin.site.register(Formation)
admin.site.register(Experience)
admin.site.register(CandidatLangue)
