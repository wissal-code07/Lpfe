"""Familles de métiers d'un opérateur télécom.

Sert à générer des données d'entraînement synthétiques réalistes pour le modèle
XGBoost (tant qu'il n'y a pas assez de décisions réelles) et des données de démonstration.
"""

FAMILLES_METIERS = {
    "reseau": {
        "titres": ["Ingénieur réseaux", "Technicien réseau télécom", "Ingénieur radio 4G/5G"],
        "competences": ["Réseaux IP", "Cisco", "4G/LTE", "5G", "Fibre optique", "Transmission",
                        "Linux", "Routage BGP"],
        "departement": "Réseau & Technique",
    },
    "dev": {
        "titres": ["Développeur Full Stack", "Développeur web", "Ingénieur logiciel"],
        "competences": ["JavaScript", "React", "Python", "Django", "SQL", "Git", "Docker", "API REST"],
        "departement": "Systèmes d'information",
    },
    "data": {
        "titres": ["Data Scientist", "Data Analyst", "Ingénieur Big Data"],
        "competences": ["Python", "Machine Learning", "SQL", "Power BI", "Statistiques", "Spark",
                        "Pandas", "XGBoost"],
        "departement": "Systèmes d'information",
    },
    "securite": {
        "titres": ["Ingénieur cybersécurité", "Analyste SOC"],
        "competences": ["Cybersécurité", "Linux", "Pare-feu", "SIEM", "Réseaux IP", "ISO 27001"],
        "departement": "Systèmes d'information",
    },
    "marketing": {
        "titres": ["Chargé de marketing digital", "Chef de produit", "Community manager"],
        "competences": ["Marketing digital", "SEO", "Réseaux sociaux", "Google Analytics",
                        "Communication", "Études de marché"],
        "departement": "Marketing",
    },
    "finance": {
        "titres": ["Contrôleur de gestion", "Comptable", "Analyste financier"],
        "competences": ["Comptabilité", "Excel", "SAP", "Contrôle de gestion", "Fiscalité", "Reporting"],
        "departement": "Finance",
    },
    "rh": {
        "titres": ["Chargé de recrutement", "Gestionnaire RH"],
        "competences": ["Recrutement", "Droit du travail", "Paie", "Communication", "Gestion des talents"],
        "departement": "Ressources humaines",
    },
    "commercial": {
        "titres": ["Conseiller commercial", "Responsable des ventes", "Chargé de clientèle"],
        "competences": ["Vente", "Négociation", "Relation client", "CRM", "Prospection"],
        "departement": "Commercial",
    },
}

REGIONS = ["nord", "est", "ouest"]
LANGUES = ["Arabe", "Français", "Anglais", "Tamazight"]
NIVEAUX_LANGUE = ["A1", "A2", "B1", "B2", "C1", "C2"]
