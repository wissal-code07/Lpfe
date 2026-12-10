from rest_framework import serializers

from .models import (
    CandidatLangue,
    Candidature,
    Competence,
    Departement,
    Domaine,
    Entretien,
    Event,
    Experience,
    Formation,
    Langue,
    Member,
    Offre,
    Region,
    Specialite,
)


class MembersSerializer(serializers.ModelSerializer):
    class Meta:
        model = Member
        fields = "__all__"


class EventSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = "__all__"


class RegionSerializer(serializers.ModelSerializer):
    libelle = serializers.CharField(source="get_nom_display", read_only=True)

    class Meta:
        model = Region
        fields = ["id", "nom", "libelle"]


class CompetenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Competence
        fields = ["id", "nom"]


class DomaineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Domaine
        fields = ["id", "nom"]


class SpecialiteSerializer(serializers.ModelSerializer):
    domaine_nom = serializers.CharField(source="domaine.nom", read_only=True)

    class Meta:
        model = Specialite
        fields = ["id", "nom", "domaine", "domaine_nom"]


class LangueSerializer(serializers.ModelSerializer):
    class Meta:
        model = Langue
        fields = ["id", "nom"]


class DepartementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Departement
        fields = ["id_departement", "nom_departement"]


class CandidatLangueSerializer(serializers.ModelSerializer):
    langue_nom = serializers.CharField(source="langue.nom", read_only=True)
    niveau_libelle = serializers.CharField(source="get_niveau_display", read_only=True)

    class Meta:
        model = CandidatLangue
        fields = ["id", "candidat", "langue", "langue_nom", "niveau", "niveau_libelle"]
        read_only_fields = ["candidat"]


class FormationSerializer(serializers.ModelSerializer):
    niveau_libelle = serializers.CharField(source="get_niveau_display", read_only=True)

    class Meta:
        model = Formation
        fields = [
            "id", "titre", "etablissement", "niveau", "niveau_libelle",
            "date_debut", "date_fin", "candidat",
        ]
        read_only_fields = ["candidat"]

    def validate(self, attrs):
        debut, fin = attrs.get("date_debut"), attrs.get("date_fin")
        if debut and fin and fin < debut:
            raise serializers.ValidationError("La date de fin doit être postérieure à la date de début.")
        return attrs


class ExperienceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Experience
        fields = ["id", "entreprise", "poste", "date_debut", "date_fin", "candidat"]
        read_only_fields = ["candidat"]

    def validate(self, attrs):
        debut, fin = attrs.get("date_debut"), attrs.get("date_fin")
        if debut and fin and fin < debut:
            raise serializers.ValidationError("La date de fin doit être postérieure à la date de début.")
        return attrs


class OffreSerializer(serializers.ModelSerializer):
    region_nom = serializers.CharField(source="region.get_nom_display", read_only=True, default=None)
    departement_nom = serializers.CharField(
        source="departement.nom_departement", read_only=True, default=None
    )
    type_contrat_libelle = serializers.CharField(source="get_type_contrat_display", read_only=True)
    competences_detail = CompetenceSerializer(source="competences", many=True, read_only=True)
    competences = serializers.PrimaryKeyRelatedField(
        queryset=Competence.objects.all(), many=True, required=False
    )
    nb_candidatures = serializers.SerializerMethodField()
    a_postule = serializers.SerializerMethodField()

    class Meta:
        model = Offre
        fields = [
            "id_offre", "titre", "description", "type_contrat", "type_contrat_libelle",
            "experience_min", "est_active", "date_creation",
            "region", "region_nom", "departement", "departement_nom",
            "competences", "competences_detail", "admin",
            "nb_candidatures", "a_postule",
        ]
        read_only_fields = ["admin", "date_creation"]

    def get_nb_candidatures(self, obj):
        annotated = getattr(obj, "nb_candidatures", None)
        return annotated if annotated is not None else obj.candidature_set.count()

    def get_a_postule(self, obj):
        request = self.context.get("request")
        candidat = getattr(getattr(request, "user", None), "candidat", None) if request else None
        if candidat is None:
            return False
        return obj.candidature_set.filter(candidat=candidat).exists()


class CandidatResumeSerializer(serializers.Serializer):
    """Résumé d'un candidat, imbriqué dans une candidature."""

    id = serializers.IntegerField()
    nom = serializers.CharField()
    prenom = serializers.CharField()
    email = serializers.EmailField()
    telephone = serializers.CharField()
    profession = serializers.CharField()
    region = serializers.CharField(source="region.get_nom_display", default=None)


class CandidatureSerializer(serializers.ModelSerializer):
    statut_libelle = serializers.CharField(source="get_statut_display", read_only=True)
    candidat_detail = CandidatResumeSerializer(source="candidat", read_only=True)
    offre_titre = serializers.CharField(source="offre.titre", read_only=True)
    offre_region = serializers.CharField(source="offre.region.get_nom_display", read_only=True, default=None)

    class Meta:
        model = Candidature
        fields = [
            "id", "candidat", "candidat_detail", "offre", "offre_titre", "offre_region",
            "date_postulation", "statut", "statut_libelle", "date_entretien",
        ]
        read_only_fields = ["candidat", "date_postulation", "statut", "date_entretien"]


class EntretienSerializer(serializers.ModelSerializer):
    type_libelle = serializers.CharField(source="get_type_entretien_display", read_only=True)
    etat_libelle = serializers.CharField(source="get_etat_display", read_only=True)
    candidat_nom = serializers.SerializerMethodField()
    candidat_email = serializers.EmailField(source="candidature.candidat.email", read_only=True)
    offre_titre = serializers.CharField(source="candidature.offre.titre", read_only=True)

    class Meta:
        model = Entretien
        fields = [
            "id_entretien", "candidature", "date_entretien", "heure_entretien",
            "type_entretien", "type_libelle", "etat", "etat_libelle", "notes",
            "candidat_nom", "candidat_email", "offre_titre",
        ]

    def get_candidat_nom(self, obj):
        c = obj.candidature.candidat
        return f"{c.prenom} {c.nom}"
