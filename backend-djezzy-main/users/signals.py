from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import User
from .services import assurer_profil_admin


@receiver(post_save, sender=User)
def creer_profil_admin(sender, instance, raw=False, **kwargs):
    """Tout compte recruteur (créé via createsuperuser, /admin/ ou le code) reçoit un profil Admin."""
    if raw:
        return
    assurer_profil_admin(instance)
