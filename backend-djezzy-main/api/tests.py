from datetime import date

from django.test import TestCase
from rest_framework.test import APIClient

from api.models import Candidature, Competence, Departement, Experience, Formation, Offre, Region
from scoring.features import ProfilCandidat, ProfilOffre, calculer_features
from scoring.model import ScoringService
from users.models import Admin, Candidat, User

MDP = "Djezzy@2025"


class BaseTest(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.nord = Region.objects.create(nom="nord")
        cls.est = Region.objects.create(nom="est")
        cls.dep = Departement.objects.create(nom_departement="Systèmes d'information")
        cls.python = Competence.objects.create(nom="Python")
        cls.django = Competence.objects.create(nom="Django")
        cls.sql = Competence.objects.create(nom="SQL")

        u = User.objects.create_user(username="rec", email="rec@djezzy.dz", password=MDP,
                                     role=User.ROLE_ADMIN, is_staff=True)
        cls.admin = u.admin  # créé automatiquement pour tout compte recruteur
        cls.admin.region = cls.nord
        cls.admin.save()
        cls.offre = Offre.objects.create(titre="Développeur Python", description="…", admin=cls.admin,
                                         region=cls.nord, departement=cls.dep, experience_min=2)
        cls.offre.competences.set([cls.python, cls.django, cls.sql])
        cls.offre_est = Offre.objects.create(titre="Comptable", description="…", admin=cls.admin, region=cls.est)

    def connecter(self, identifiant, espace="candidat"):
        url = "/api/users/admin/login/" if espace == "admin" else "/api/users/login/"
        r = self.client.post(url, {"username": identifiant, "password": MDP}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + r.data["access"])
        return r.data

    def setUp(self):
        self.client = APIClient()

    def inscrire(self, username="wissal", competences=("Python", "Django")):
        payload = {
            "username": username, "email": f"{username}@ex.dz", "password": MDP, "password2": MDP,
            "first_name": "Wissal", "last_name": "B", "sexe": "femme", "date_naissance": "1999-03-01",
            "telephone": "0550000000", "region": "nord", "profession": "Développeuse Python",
            "competences": list(competences),
            "formations": [{"titre": "Master informatique", "etablissement": "USTHB", "niveau": "master",
                            "date_debut": "2018-09-01", "date_fin": "2023-07-01"}],
            "experiences": [{"entreprise": "Yassir", "poste": "Développeuse Django",
                             "date_debut": "2021-01-01", "date_fin": None}],
            "langues": [{"nom": "Anglais", "niveau": "B2"}],
        }
        return self.client.post("/api/users/register/candidat/", payload, format="json")


class AuthTests(BaseTest):
    def test_inscription_cree_le_parcours(self):
        r = self.inscrire()
        self.assertEqual(r.status_code, 201, r.content)
        self.assertIn("access", r.data)
        c = Candidat.objects.get(user__username="wissal")
        self.assertEqual(c.region, self.nord)
        self.assertEqual(c.formations.count(), 1)
        self.assertEqual(c.experiences.count(), 1)
        self.assertEqual(c.langues.count(), 1)

    def test_mots_de_passe_differents(self):
        r = self.client.post("/api/users/register/candidat/", {
            "username": "x", "email": "x@x.dz", "password": MDP, "password2": "autre",
            "first_name": "a", "last_name": "b", "sexe": "homme", "date_naissance": "2000-01-01",
            "telephone": "1",
        }, format="json")
        self.assertEqual(r.status_code, 400)

    def test_connexion_par_email_et_separation_des_espaces(self):
        self.inscrire()
        self.connecter("wissal@ex.dz")
        r = self.client.post("/api/users/admin/login/", {"email": "wissal@ex.dz", "password": MDP}, format="json")
        self.assertEqual(r.status_code, 403)
        data = APIClient().post("/api/users/admin/login/", {"email": "rec@djezzy.dz", "password": MDP},
                                format="json").data
        self.assertEqual(data["user"]["role"], "admin")

    def test_mauvais_mot_de_passe(self):
        r = self.client.post("/api/users/login/", {"username": "rec", "password": "faux"}, format="json")
        self.assertEqual(r.status_code, 401)


class CandidatureTests(BaseTest):
    def test_parcours_complet(self):
        self.inscrire()
        self.connecter("wissal")
        r = self.client.post("/api/candidatures/", {"offre": self.offre.pk}, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        r = self.client.post("/api/candidatures/", {"offre": self.offre.pk}, format="json")
        self.assertEqual(r.status_code, 400)  # pas de double candidature
        self.assertEqual(len(self.client.get("/api/candidatures/").data), 1)

        # Le candidat ne peut pas changer le statut
        cid = Candidature.objects.get().pk
        self.assertEqual(self.client.patch(f"/api/candidatures/{cid}/statut/", {"statut": "accepte"}).status_code, 403)

        self.client.credentials()
        self.connecter("rec", "admin")
        r = self.client.patch(f"/api/candidatures/{cid}/statut/", {"statut": "accepte"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(Candidature.objects.get().statut, "accepte")

        r = self.client.post("/api/entretiens/", {
            "candidature": cid, "date_entretien": "2030-01-10", "heure_entretien": "10:00",
            "type_entretien": "video",
        }, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(self.client.get("/api/dashboard/").data["entretiens_a_venir"], 1)

    def test_offres_publiques_et_creation_par_recruteur(self):
        self.assertEqual(len(self.client.get("/api/offres/").data), 2)
        r = self.client.post("/api/offres/", {"titre": "X", "description": "Y"}, format="json")
        self.assertIn(r.status_code, (401, 403))
        self.connecter("rec", "admin")
        r = self.client.post("/api/offres/", {"titre": "Data analyst", "description": "…",
                                              "competences": [self.sql.pk]}, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(r.data["region"], self.nord.pk)  # région du recruteur par défaut


class ScoringTests(BaseTest):
    def test_features(self):
        c = ProfilCandidat(competences={"python", "django"}, annees_experience=3, niveau_etudes=3,
                           langues={"arabe": 6}, region="nord", texte="Développeur Python", completude=1)
        o = ProfilOffre(competences={"python", "django", "sql"}, experience_min=2, region="nord",
                        titre="Développeur Python")
        x, details = calculer_features(c, o)
        self.assertAlmostEqual(x[0], 2 / 3)
        self.assertEqual(details["competences_manquantes"], ["sql"])

    def test_monotonie_competences(self):
        """Plus de compétences requises maîtrisées ne doit jamais baisser le score."""
        service = ScoringService.get()
        base = dict(annees_experience=2, niveau_etudes=2, langues={"arabe": 6}, region="nord",
                    texte="Développeur", completude=0.8)
        o = ProfilOffre(competences={"python", "django", "sql"}, experience_min=2, region="nord",
                        titre="Développeur Python")
        scores = [
            service.scorer_paires([(ProfilCandidat(competences=set(comps), **base), o)])[0]["score"]
            for comps in ([], ["python"], ["python", "django"], ["python", "django", "sql"])
        ]
        self.assertEqual(scores, sorted(scores))
        self.assertGreater(scores[-1], scores[0])

    def test_endpoints_scoring(self):
        self.inscrire("bon", competences=("Python", "Django", "SQL"))
        self.client.credentials()
        self.inscrire("faible", competences=("Vente",))
        for username in ("bon", "faible"):
            c = Candidat.objects.get(user__username=username)
            Candidature.objects.create(candidat=c, offre=self.offre)

        self.connecter("rec", "admin")
        r = self.client.get(f"/api/scoring/candidatures/?offre={self.offre.pk}")
        self.assertEqual(r.status_code, 200)
        self.assertEqual([d["candidat_email"] for d in r.data], ["bon@ex.dz", "faible@ex.dz"])
        self.assertEqual(r.data[0]["rang"], 1)

        detail = self.client.get(f"/api/scoring/candidatures/{r.data[0]['candidature_id']}/").data
        self.assertEqual(len(detail["facteurs"]), 10)
        self.assertTrue(0 <= detail["score"] <= 100)

        meta = self.client.get("/api/scoring/modele/").data
        self.assertGreater(meta["metriques"]["auc"], 0.7)

        self.client.credentials()
        self.connecter("bon")
        reco = self.client.get("/api/scoring/recommandations/").data
        self.assertEqual(reco[0]["offre_id"], self.offre.pk)


class AdminTests(BaseTest):
    def test_superuser_sans_profil_peut_tout_faire(self):
        User.objects.create_superuser(username="admin", email="admin@gmail.com", password=MDP)
        u = User.objects.get(username="admin")
        self.assertTrue(hasattr(u, "admin"))
        self.assertEqual(u.role, "admin")
        self.assertIsNone(u.admin.region)  # aucune région = toutes les régions

        # connexion par nom d'utilisateur ou e-mail
        self.connecter("admin", "admin")
        self.connecter("admin@gmail.com", "admin")
        self.assertEqual(self.client.get("/api/users/profile/admin/").status_code, 200)
        r = self.client.post("/api/offres/", {"titre": "Ingénieur 5G", "description": "…",
                                              "region": self.est.pk}, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        # sans région, il voit les offres de toutes les régions
        self.assertEqual(len(self.client.get("/api/offres/").data), 3)
        self.assertEqual(self.client.get("/api/dashboard/").status_code, 200)
        self.assertEqual(self.client.get("/api/scoring/modele/").status_code, 200)

    def test_profil_admin_modifiable(self):
        self.connecter("rec", "admin")
        r = self.client.patch("/api/users/profile/admin/", {"prenom": "Nadia", "nom_admin": "Belkacem"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(self.client.get("/api/users/me/").data["prenom"], "Nadia")

    def test_candidat_refuse_dans_espace_recruteur(self):
        self.inscrire()
        r = self.client.post("/api/users/admin/login/", {"username": "wissal", "password": MDP}, format="json")
        self.assertEqual(r.status_code, 403)
        self.assertFalse(hasattr(User.objects.get(username="wissal"), "admin"))
