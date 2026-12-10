from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers

from api.models import CandidatLangue, Competence, Experience, Formation, Langue, Region
from api.serializers import (
    CandidatLangueSerializer,
    CompetenceSerializer,
    ExperienceSerializer,
    FormationSerializer,
    SpecialiteSerializer,
)

from .models import Admin, Candidat, User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "role", "is_staff"]


def resoudre_region(valeur):
    """Accepte un id de région ou son nom (« Est », « nord »…)."""
    if valeur in (None, ""):
        return None
    if isinstance(valeur, Region):
        return valeur
    if str(valeur).isdigit():
        return Region.objects.filter(pk=int(valeur)).first()
    return Region.objects.filter(nom__iexact=str(valeur).strip()).first()


def resoudre_competences(valeurs):
    """Accepte des ids ou des noms ; crée les compétences inconnues."""
    resultat = []
    for v in valeurs or []:
        if isinstance(v, dict):
            v = v.get("id") or v.get("nom")
        if v in (None, ""):
            continue
        if str(v).isdigit():
            c = Competence.objects.filter(pk=int(v)).first()
        else:
            nom = str(v).strip()
            c = Competence.objects.filter(nom__iexact=nom).first() or Competence.objects.create(nom=nom)
        if c and c not in resultat:
            resultat.append(c)
    return resultat


class AdminSerializer(serializers.ModelSerializer):
    region_nom = serializers.CharField(source="region.get_nom_display", read_only=True, default=None)
    username = serializers.CharField(source="user.username", read_only=True)
    nb_offres = serializers.IntegerField(source="offres.count", read_only=True)

    class Meta:
        model = Admin
        fields = [
            "id", "username", "email_admin", "nom_admin", "prenom", "date_naissance",
            "adresse", "telephone", "region", "region_nom", "nb_offres",
        ]
        read_only_fields = ["email_admin", "region"]


class CandidatSerializer(serializers.ModelSerializer):
    """Profil complet d'un candidat (lecture)."""

    username = serializers.CharField(source="user.username", read_only=True)
    region_nom = serializers.CharField(source="region.get_nom_display", read_only=True, default=None)
    competences_detail = CompetenceSerializer(source="competences", many=True, read_only=True)
    specialite_detail = SpecialiteSerializer(source="specialite", many=True, read_only=True)
    formations = FormationSerializer(many=True, read_only=True)
    experiences = ExperienceSerializer(many=True, read_only=True)
    langues = CandidatLangueSerializer(many=True, read_only=True)

    class Meta:
        model = Candidat
        fields = [
            "id", "username", "email", "nom", "prenom", "sexe", "date_naissance", "telephone",
            "profession", "description", "photo_profil", "region", "region_nom",
            "competences", "competences_detail", "specialite", "specialite_detail",
            "formations", "experiences", "langues",
        ]


class CandidatUpdateSerializer(serializers.ModelSerializer):
    """Mise à jour du profil par le candidat lui-même."""

    region = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    competences = serializers.ListField(child=serializers.CharField(), required=False)

    class Meta:
        model = Candidat
        fields = [
            "nom", "prenom", "sexe", "date_naissance", "telephone", "profession",
            "description", "region", "competences", "specialite", "photo_profil",
        ]
        extra_kwargs = {"specialite": {"required": False}, "photo_profil": {"required": False}}

    def validate_region(self, value):
        return resoudre_region(value)

    def update(self, instance, validated_data):
        competences = validated_data.pop("competences", None)
        instance = super().update(instance, validated_data)
        if competences is not None:
            instance.competences.set(resoudre_competences(competences))
        user = instance.user
        user.first_name, user.last_name = instance.prenom, instance.nom
        user.save(update_fields=["first_name", "last_name"])
        return instance


class _FormationInscription(serializers.Serializer):
    titre = serializers.CharField(max_length=200)
    etablissement = serializers.CharField(max_length=200)
    niveau = serializers.ChoiceField(choices=Formation.NIVEAU_CHOICES, default="licence")
    date_debut = serializers.DateField()
    date_fin = serializers.DateField(required=False, allow_null=True)


class _ExperienceInscription(serializers.Serializer):
    entreprise = serializers.CharField(max_length=200)
    poste = serializers.CharField(max_length=100)
    date_debut = serializers.DateField()
    date_fin = serializers.DateField(required=False, allow_null=True)


class _LangueInscription(serializers.Serializer):
    nom = serializers.CharField(max_length=100)
    niveau = serializers.ChoiceField(choices=CandidatLangue.LEVEL_CHOICES)


class CandidatRegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    password2 = serializers.CharField(write_only=True)
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)
    sexe = serializers.ChoiceField(choices=Candidat.SEXE_CHOICES)
    date_naissance = serializers.DateField()
    telephone = serializers.CharField(max_length=20)
    region = serializers.CharField(required=False, allow_blank=True)
    profession = serializers.CharField(max_length=100, required=False, allow_blank=True)
    description = serializers.CharField(required=False, allow_blank=True)
    formations = _FormationInscription(many=True, required=False)
    experiences = _ExperienceInscription(many=True, required=False)
    langues = _LangueInscription(many=True, required=False)
    competences = serializers.ListField(child=serializers.CharField(), required=False)

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("Ce nom d'utilisateur est déjà pris.")
        return value

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(email__iexact=value).exists() or Candidat.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Un compte existe déjà avec cet e-mail.")
        return value

    def validate(self, attrs):
        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password2": "Les mots de passe ne correspondent pas."})
        validate_password(attrs["password"])
        return attrs

    @transaction.atomic
    def create(self, data):
        user = User.objects.create_user(
            username=data["username"],
            email=data["email"],
            password=data["password"],
            first_name=data["first_name"],
            last_name=data["last_name"],
            role=User.ROLE_CANDIDAT,
        )
        candidat = Candidat.objects.create(
            user=user,
            email=data["email"],
            nom=data["last_name"],
            prenom=data["first_name"],
            sexe=data["sexe"],
            date_naissance=data["date_naissance"],
            telephone=data["telephone"],
            profession=data.get("profession", ""),
            description=data.get("description", ""),
            region=resoudre_region(data.get("region")),
        )
        candidat.competences.set(resoudre_competences(data.get("competences")))
        for f in data.get("formations", []):
            Formation.objects.create(candidat=candidat, **f)
        for e in data.get("experiences", []):
            Experience.objects.create(candidat=candidat, **e)
        for lang in data.get("langues", []):
            langue = Langue.objects.filter(nom__iexact=lang["nom"].strip()).first() or Langue.objects.create(
                nom=lang["nom"].strip().capitalize()
            )
            CandidatLangue.objects.create(candidat=candidat, langue=langue, niveau=lang["niveau"])
        return candidat
