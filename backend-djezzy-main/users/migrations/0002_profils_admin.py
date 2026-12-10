"""Crée le profil Admin manquant des comptes recruteurs existants (ex. superuser)."""

from django.db import migrations
from django.db.models import Q


def creer_profils(apps, schema_editor):
    User = apps.get_model("users", "User")
    Admin = apps.get_model("users", "Admin")
    Candidat = apps.get_model("users", "Candidat")
    candidats = set(Candidat.objects.values_list("user_id", flat=True))
    for user in User.objects.filter(Q(is_staff=True) | Q(is_superuser=True) | Q(role="admin")):
        if user.pk in candidats:
            continue
        User.objects.filter(pk=user.pk).update(role="admin", is_admin=True)
        if not Admin.objects.filter(user_id=user.pk).exists():
            Admin.objects.create(
                user_id=user.pk,
                email_admin=user.email,
                nom_admin=user.last_name or user.username.split("@")[0],
                prenom=user.first_name or "",
                adresse="",
                telephone="",
                region=None,
            )


class Migration(migrations.Migration):
    dependencies = [("users", "0001_initial")]
    operations = [migrations.RunPython(creer_profils, migrations.RunPython.noop)]
