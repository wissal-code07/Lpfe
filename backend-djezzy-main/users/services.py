"""Règles partagées sur les comptes."""


def est_compte_recruteur(user):
    return bool(user.is_staff or user.is_superuser or user.role == "admin")


def assurer_profil_admin(user):
    """
    Garantit qu'un compte recruteur (staff, superuser ou rôle admin) possède
    un profil Admin et le rôle « admin ». Retourne le profil, ou None pour un candidat.
    """
    from .models import Admin, User

    if not est_compte_recruteur(user) or hasattr(user, "candidat"):
        return getattr(user, "admin", None)

    if user.role != User.ROLE_ADMIN or not user.is_admin:
        User.objects.filter(pk=user.pk).update(role=User.ROLE_ADMIN, is_admin=True)
        user.role, user.is_admin = User.ROLE_ADMIN, True

    admin = Admin.objects.filter(user=user).first()
    if admin is None:
        admin = Admin.objects.create(
            user=user,
            email_admin=user.email,
            nom_admin=user.last_name or user.username.split("@")[0],
            prenom=user.first_name or "",
            region=None,  # aucune région = accès à toutes les régions
        )
        user.admin = admin
    return admin
