from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("candidats", views.CandidatViewSet, basename="candidat")

urlpatterns = [
    path("login/", views.LoginView.as_view(), name="login"),
    path("admin/login/", views.AdminLoginView.as_view(), name="admin-login"),
    path("logout/", views.LogoutView.as_view(), name="logout"),
    path("me/", views.MeView.as_view(), name="me"),
    path("password/", views.ChangePasswordView.as_view(), name="change-password"),
    path("register/candidat/", views.RegisterCandidatView.as_view(), name="register-candidat"),
    path("profile/admin/", views.AdminProfileView.as_view(), name="profile-admin"),
    path("profile/candidat/", views.CandidatProfileView.as_view(), name="profile-candidat"),
    path("", include(router.urls)),
]
