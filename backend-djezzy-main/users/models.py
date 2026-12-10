from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.utils import timezone


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create_user(self, username, email, password, **extra_fields):
        if not email:
            raise ValueError("L'adresse email est obligatoire.")
        email = self.normalize_email(email)
        username = username or email
        user = self.model(username=username, email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, username=None, email=None, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        extra_fields.setdefault("role", User.ROLE_CANDIDAT)
        return self._create_user(username, email, password, **extra_fields)

    def create_superuser(self, username=None, email=None, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_admin", True)
        extra_fields.setdefault("role", User.ROLE_ADMIN)
        return self._create_user(username, email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_ADMIN = "admin"
    ROLE_CANDIDAT = "candidat"
    ROLE_CHOICES = [(ROLE_ADMIN, "Administrateur"), (ROLE_CANDIDAT, "Candidat")]

    username = models.CharField(max_length=150, unique=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default=ROLE_CANDIDAT)
    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=150, blank=True)
    last_name = models.CharField(max_length=150, blank=True)
    is_staff = models.BooleanField(default=False)
    is_admin = models.BooleanField(default=False)
    start_date = models.DateTimeField(default=timezone.now)
    is_active = models.BooleanField(default=True)

    objects = UserManager()

    USERNAME_FIELD = "username"
    EMAIL_FIELD = "email"
    REQUIRED_FIELDS = ["email"]

    def __str__(self):
        return self.username

    @property
    def is_recruteur(self):
        return self.role == self.ROLE_ADMIN or self.is_staff or hasattr(self, "admin")


class Candidat(models.Model):
    SEXE_CHOICES = [("homme", "Homme"), ("femme", "Femme")]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="candidat")
    email = models.EmailField(unique=True)
    nom = models.CharField(max_length=100)
    prenom = models.CharField(max_length=100)
    sexe = models.CharField(max_length=10, choices=SEXE_CHOICES)
    date_naissance = models.DateField()
    telephone = models.CharField(max_length=20)
    profession = models.CharField(max_length=100, blank=True)
    description = models.TextField(blank=True)
    photo_profil = models.ImageField(upload_to="photos_profil/", null=True, blank=True)
    region = models.ForeignKey("api.Region", on_delete=models.SET_NULL, null=True, blank=True)
    competences = models.ManyToManyField("api.Competence", blank=True)
    specialite = models.ManyToManyField("api.Specialite", blank=True)

    def __str__(self):
        return f"{self.prenom} {self.nom}"


class Admin(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="admin")
    email_admin = models.EmailField()
    nom_admin = models.CharField(max_length=100)
    prenom = models.CharField(max_length=100)
    date_naissance = models.DateField(null=True, blank=True)
    adresse = models.CharField(max_length=100, blank=True)
    telephone = models.CharField(max_length=20, blank=True)
    region = models.ForeignKey("api.Region", on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return f"{self.prenom} {self.nom_admin}"
