from rest_framework import generics
from ..serializers import *
from ..models import *
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework import viewsets
from rest_framework.response import Response
from rest_framework.decorators import action, api_view, permission_classes
from django.contrib.auth import authenticate
from rest_framework import permissions
from django.core.mail import send_mail
from django.conf import settings
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

class DepartementView(generics.ListCreateAPIView):
    queryset = Departement.objects.all()
    serializer_class = DepartementSerializer


class DepartementEditView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Departement.objects.all()
    serializer_class = DepartementSerializer
    lookup_field = 'pk'


class DepartementViewSet(viewsets.ModelViewSet):
    queryset = Departement.objects.all()
    serializer_class = DepartementSerializer


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def liste_offres_api(request):
    """
    Récupère la liste des offres d'emploi disponibles.
    Peut être filtrée par région si spécifié.
    """
    region_id = request.query_params.get('region')
    
    # Filtrer par région si spécifié
    if region_id:
        try:
            offres = Offre.objects.filter(region_id=region_id)
        except ValueError:
            return Response({"detail": "ID de région invalide"}, status=status.HTTP_400_BAD_REQUEST)
    else:
        offres = Offre.objects.all()
    
    # Si l'utilisateur est un candidat, vérifier s'il a déjà postulé
    candidatures_ids = []
    if hasattr(request.user, 'candidat'):
        candidatures = Candidature.objects.filter(candidat=request.user.candidat)
        candidatures_ids = [c.offre.id_offre for c in candidatures]
    
    serializer = OffreSerializer(offres, many=True)
    
    # Ajouter l'information sur les candidatures aux données
    data = serializer.data
    for offre in data:
        offre['a_postule'] = offre['id_offre'] in candidatures_ids
    
    return Response(data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def detail_candidature(request, id):
    """
    Récupère les détails d'une candidature spécifique.
    """
    try:
        # Vérifier si la candidature appartient au candidat connecté
        candidature = Candidature.objects.get(id=id, candidat=request.user.candidat)
        serializer = CandidatureSerializer(candidature)
        return Response(serializer.data)
    except Candidature.DoesNotExist:
        return Response({"detail": "Candidature non trouvée ou accès non autorisé."}, 
                       status=status.HTTP_404_NOT_FOUND)
