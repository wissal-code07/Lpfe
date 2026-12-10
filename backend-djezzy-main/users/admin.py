from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import Admin, Candidat, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "email", "first_name", "last_name", "role", "is_staff", "is_active")
    list_filter = ("role", "is_staff", "is_active")
    search_fields = ("username", "email", "first_name", "last_name")
    ordering = ("username",)
    fieldsets = (
        (None, {"fields": ("username", "email", "password")}),
        ("Identité", {"fields": ("first_name", "last_name", "role")}),
        ("Droits", {"fields": ("is_active", "is_staff", "is_admin", "is_superuser", "groups", "user_permissions")}),
        ("Dates", {"fields": ("last_login", "start_date")}),
    )
    add_fieldsets = (
        (None, {"classes": ("wide",), "fields": ("username", "email", "role", "password1", "password2")}),
    )


@admin.register(Candidat)
class CandidatAdmin(admin.ModelAdmin):
    list_display = ("prenom", "nom", "email", "profession", "region")
    list_filter = ("region", "sexe")
    search_fields = ("nom", "prenom", "email", "profession")
    filter_horizontal = ("competences", "specialite")


@admin.register(Admin)
class AdminAdmin(admin.ModelAdmin):
    list_display = ("prenom", "nom_admin", "email_admin", "region")
    list_filter = ("region",)
