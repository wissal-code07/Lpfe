from rest_framework import permissions


def est_recruteur(user):
    """Un recruteur est un administrateur Djezzy (staff, rôle admin ou profil Admin)."""
    if not (user and user.is_authenticated):
        return False
    if hasattr(user, "candidat"):
        return False
    return bool(
        user.is_staff
        or user.is_superuser
        or getattr(user, "role", None) == "admin"
        or hasattr(user, "admin")
    )


def est_candidat(user):
    return bool(user and user.is_authenticated and hasattr(user, "candidat"))


class IsAdmin(permissions.BasePermission):
    """Accès réservé aux recruteurs / administrateurs."""

    message = "Action réservée aux recruteurs."

    def has_permission(self, request, view):
        return est_recruteur(request.user)


class IsCandidat(permissions.BasePermission):
    message = "Action réservée aux candidats."

    def has_permission(self, request, view):
        return est_candidat(request.user)


class IsAdminOrReadOnly(permissions.BasePermission):
    """Lecture pour tous, écriture pour les recruteurs."""

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return est_recruteur(request.user)
