from rest_framework import generics
from ..serializers import *
from ..models import *
from rest_framework.permissions import IsAuthenticatedOrReadOnly

class OffreView(generics.ListCreateAPIView):
    # permission_classes = [IsAuthenticatedOrReadOnly]
    queryset = Offre.objects.all()
    serializer_class = OffreSerializer


class OffreEditView(generics.RetrieveUpdateDestroyAPIView):
    # permission_classes = [IsAuthenticatedOrReadOnly]
    queryset = Offre.objects.all()
    serializer_class = OffreSerializer
    lookup_field = 'pk'

from ..models import Entretien, Departement
from ..serializers import EntretienSerializer, DepartementSerializer
from rest_framework.response import Response
from rest_framework.decorators import action, api_view, permission_classes
from django.contrib.auth import authenticate
from rest_framework import permissions
from django.core.mail import send_mail
from django.conf import settings
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny,IsAdminUser
from ..permissions import IsAdmin

from rest_framework import viewsets




class OffreViewSet(viewsets.ModelViewSet):
    """
    Permet à l'administrateur de gérer les offres d'emploi de sa région uniquement.
    Les candidats peuvent voir toutes les offres mais ne peuvent pas les modifier.
    """
    queryset = Offre.objects.all()
    serializer_class = OffreSerializer
    permission_classes = [AllowAny]  # Autorisation de base: lecture pour tous

    def get_permissions(self):
        """
        Retourne les offres de l'administrateur uniquement pour sa propre région.
        Si l'utilisateur est un administrateur, il peut gérer les offres de toutes les régions.
        """
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdmin()]
        return [AllowAny()]

    def get_queryset(self):
        """
        Retourne les offres de l'administrateur uniquement pour sa propre région.
        Si l'utilisateur est un administrateur, il peut gérer les offres de toutes les régions.
        """
        if self.request.user.is_authenticated and self.request.user.is_staff:
            return Offre.objects.all()
        elif self.request.user.is_authenticated and hasattr(self.request.user, 'admin'):
            admin = self.request.user.admin  # accès à l'objet Admin lié
            return Offre.objects.filter(admin=admin, region=admin.region)
        return Offre.objects.all()  # Les candidats peuvent voir toutes les offres 

    @action(detail=True, methods=['get'], permission_classes=[IsAdmin])
    def candidats(self, request, pk=None):
        """
        Permet à l'administrateur de voir les candidats ayant postulé à une offre spécifique.
        """
        offre = self.get_object()
        candidatures = Candidature.objects.filter(offre=offre)
        serializer = CandidatureSerializer(candidatures, many=True)
        return Response(serializer.data)