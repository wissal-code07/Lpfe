from django.contrib.auth import authenticate
from django.db.models import Q
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from api.permissions import IsAdmin, IsCandidat, est_candidat, est_recruteur

from .models import Candidat, User
from .services import assurer_profil_admin
from .serializers import (
    AdminSerializer,
    CandidatRegisterSerializer,
    CandidatSerializer,
    CandidatUpdateSerializer,
)


def infos_session(user):
    """Ce que le frontend garde en mémoire après la connexion."""
    role = "admin" if est_recruteur(user) else "candidat"
    if hasattr(user, "candidat"):
        nom, prenom = user.candidat.nom, user.candidat.prenom
    elif hasattr(user, "admin"):
        nom, prenom = user.admin.nom_admin, user.admin.prenom
    else:
        nom, prenom = user.last_name, user.first_name
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": role,
        "nom": nom,
        "prenom": prenom,
        "candidat_id": getattr(getattr(user, "candidat", None), "id", None),
        "admin_id": getattr(getattr(user, "admin", None), "id", None),
    }


def tokens_pour(user):
    refresh = RefreshToken.for_user(user)
    return {"access": str(refresh.access_token), "refresh": str(refresh)}


def authentifier(request, identifiant, password):
    """Connexion avec le nom d'utilisateur OU l'adresse e-mail."""
    if not identifiant or not password:
        return None
    user = User.objects.filter(Q(username__iexact=identifiant) | Q(email__iexact=identifiant)).first()
    if user is None:
        return None
    return authenticate(request, username=user.username, password=password)


class LoginView(APIView):
    """Connexion candidat (et admin) : {username|email, password}."""

    permission_classes = [permissions.AllowAny]
    espace = "candidat"

    def post(self, request):
        identifiant = (
            request.data.get("username") or request.data.get("email") or request.data.get("email_admin")
        )
        user = authentifier(request, identifiant, request.data.get("password"))
        if user is None:
            return Response(
                {"detail": "Identifiants invalides."}, status=status.HTTP_401_UNAUTHORIZED
            )
        if self.espace == "admin":
            if not est_recruteur(user) or hasattr(user, "candidat"):
                return Response(
                    {"detail": "Ce compte n'a pas accès à l'espace recruteur."},
                    status=status.HTTP_403_FORBIDDEN,
                )
            assurer_profil_admin(user)
        if self.espace == "candidat" and not est_candidat(user):
            return Response(
                {"detail": "Utilisez l'espace recruteur pour vous connecter avec ce compte."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response({**tokens_pour(user), "user": infos_session(user)})


class AdminLoginView(LoginView):
    espace = "admin"


class LogoutView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        refresh = request.data.get("refresh") or request.data.get("refresh_token")
        if refresh:
            try:
                RefreshToken(refresh).blacklist()
            except TokenError:
                pass
        return Response(status=status.HTTP_205_RESET_CONTENT)


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(infos_session(request.user))


class RegisterCandidatView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = CandidatRegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        candidat = serializer.save()
        return Response(
            {**tokens_pour(candidat.user), "user": infos_session(candidat.user)},
            status=status.HTTP_201_CREATED,
        )


class AdminProfileView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        return Response(AdminSerializer(assurer_profil_admin(request.user)).data)

    def patch(self, request):
        admin = assurer_profil_admin(request.user)
        serializer = AdminSerializer(admin, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        admin = serializer.save()
        request.user.first_name, request.user.last_name = admin.prenom, admin.nom_admin
        request.user.save(update_fields=["first_name", "last_name"])
        return Response(AdminSerializer(admin).data)


class CandidatProfileView(APIView):
    """Profil du candidat connecté."""

    permission_classes = [IsCandidat]

    def get(self, request):
        return Response(CandidatSerializer(request.user.candidat, context={"request": request}).data)

    def patch(self, request):
        serializer = CandidatUpdateSerializer(request.user.candidat, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(CandidatSerializer(request.user.candidat, context={"request": request}).data)

    put = patch


class CandidatViewSet(viewsets.ReadOnlyModelViewSet):
    """Consultation des profils candidats par les recruteurs."""

    serializer_class = CandidatSerializer
    permission_classes = [IsAdmin]
    pagination_class = None

    def get_queryset(self):
        return Candidat.objects.select_related("region", "user").prefetch_related(
            "competences", "specialite", "formations", "experiences", "langues__langue"
        )


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        from django.contrib.auth.password_validation import validate_password
        from django.core.exceptions import ValidationError

        user = request.user
        if not user.check_password(request.data.get("ancien", "")):
            return Response({"ancien": ["Mot de passe actuel incorrect."]}, status=400)
        nouveau = request.data.get("nouveau", "")
        try:
            validate_password(nouveau, user)
        except ValidationError as e:
            return Response({"nouveau": e.messages}, status=400)
        user.set_password(nouveau)
        user.save()
        return Response({"detail": "Mot de passe modifié."})
