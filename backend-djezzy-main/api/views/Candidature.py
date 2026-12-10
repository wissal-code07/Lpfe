from rest_framework import generics
from ..serializers import *
from ..models import *
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework import viewsets
from rest_framework.response import Response
from rest_framework.decorators import action, api_view, permission_classes
from django.contrib.auth import authenticate, login
from rest_framework import permissions, status
from django.core.exceptions import ValidationError
from django.utils import timezone
from ..permissions import IsAdmin
from django.core.mail import send_mail
class CandidatureView(generics.ListCreateAPIView):
    # permission_classes = [IsAuthenticatedOrReadOnly]
    queryset = Candidature.objects.all()
    serializer_class = CandidatureSerializer


class CandidatureEditView(generics.RetrieveUpdateDestroyAPIView):
    # permission_classes = [IsAuthenticatedOrReadOnly]
    queryset = Candidature.objects.all()
    serializer_class = CandidatureSerializer
    lookup_field = 'pk'

class CandidatureViewSet(viewsets.ModelViewSet):
    """
    Vue pour gérer les candidatures.
    """
    queryset = Candidature.objects.all()
    serializer_class = CandidatureSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """
        Filtre les candidatures:
        - Admins: candidatures de leur région
        - Candidats: leurs propres candidatures
        """
        if hasattr(self.request.user, 'admin'):
            admin = self.request.user.admin
            return Candidature.objects.filter(offre__region=admin.region)
        elif hasattr(self.request.user, 'candidat'):
            return Candidature.objects.filter(candidat=self.request.user.candidat)
        return Candidature.objects.none()

    def perform_create(self, serializer):
        """
        Lorsqu'un candidat postule, cette méthode s'assure que la candidature
        est bien associée au candidat connecté.
        """
        if not hasattr(self.request.user, 'candidat'):
            raise ValidationError("Seuls les candidats peuvent postuler à une offre.")
        
        candidat = self.request.user.candidat
        offre = serializer.validated_data['offre']
        
        # Vérifier si le candidat a déjà postulé à cette offre
        if Candidature.objects.filter(candidat=candidat, offre=offre).exists():
            raise ValidationError("Vous avez déjà postulé à cette offre.")
        
        serializer.save(candidat=candidat, date_postulation=timezone.now())

    @action(detail=True, methods=['patch'], permission_classes=[IsAdmin])
    def changer_statut(self, request, pk=None):
        """
        Permet à l'administrateur de changer le statut d'une candidature.
        """
        candidature = self.get_object()
        statut = request.data.get('statut')

        if statut not in ['en_attente', 'accepte', 'refuse']:
            return Response({'detail': 'Statut invalide'}, status=status.HTTP_400_BAD_REQUEST)

        # Vérifie que la candidature fait partie de la région de l'admin
        if hasattr(request.user, 'admin') and candidature.offre.region != request.user.admin.region:
            return Response({'detail': 'Accès interdit aux candidatures d\'autres régions.'}, status=status.HTTP_403_FORBIDDEN)

        candidature.statut = statut
        candidature.save()
        return Response({'detail': 'Statut mis à jour'}, status=status.HTTP_200_OK)
        
    @action(detail=True, methods=['post'], permission_classes=[IsAdmin])
    def traiter_candidature(self, request, pk=None):
        """
        Permet à l'administrateur de traiter une candidature (accepter ou refuser).
        """
        candidature = self.get_object()
        action = request.data.get('action')  # "accepter" ou "refuser"

        if action == 'accepter':
            # Logique pour accepter la candidature
            candidature.status = 'acceptée'
            candidature.save()
            
            # Envoyer un e-mail d'acceptation
            sujet = "Votre candidature a été acceptée"
            message = f"Bonjour {candidature.candidat.nom},\n\nVotre candidature a été acceptée. Veuillez vous présenter pour un entretien le {candidature.date_entretien}."
            envoyer_email(sujet, message, candidature.candidat.email)

            return Response({"detail": "Candidature acceptée et e-mail envoyé."}, status=status.HTTP_200_OK)

        elif action == 'refuser':
            # Logique pour refuser la candidature
            candidature.status = 'refusée'
            candidature.save()
        
            # Envoyer un e-mail de refus
            sujet = "Votre candidature a été refusée"
            message = f"Bonjour {candidature.candidat.nom},\n\nNous sommes désolés de vous informer que votre candidature a été refusée."
            envoyer_email(sujet, message, candidature.candidat.email)

            return Response({"detail": "Candidature refusée et e-mail envoyé."}, status=status.HTTP_200_OK)

        else:
            return Response({"detail": "Action invalide."}, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
def login_view(request):
    """
    Vue de connexion pour les utilisateurs (candidats et admins).
    """
    email = request.data.get('email')
    password = request.data.get('password')

    # Custom authentication by email
    from django.contrib.auth import get_user_model
    User = get_user_model()
    try:
        user_obj = User.objects.get(email=email)
        username = user_obj.get_username()
    except User.DoesNotExist:
        return Response({'error': 'Identifiants invalides'}, status=400)

    user = authenticate(request, username=username, password=password)

from rest_framework.permissions import AllowAny
class CandidatureViewSet(viewsets.ModelViewSet):
    queryset = Candidature.objects.all()
    serializer_class = CandidatureSerializer
    permission_classes = [AllowAny]     