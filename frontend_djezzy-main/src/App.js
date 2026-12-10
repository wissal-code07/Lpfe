import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { AuthProvider, RequireRole } from './auth/AuthContext';
import { Empty, ToastProvider } from './components/ui';
import AppLayout from './layouts/AppLayout';
import PublicLayout from './layouts/PublicLayout';

import APropos from './pages/public/APropos';
import Connexion from './pages/public/Connexion';
import ConnexionAdmin from './pages/public/ConnexionAdmin';
import Contact from './pages/public/Contact';
import Home from './pages/public/Home';
import OffreDetail from './pages/public/OffreDetail';
import Offres from './pages/public/Offres';

import MesCandidatures from './pages/candidat/MesCandidatures';
import OffresPourMoi from './pages/candidat/OffresPourMoi';
import ProfilCandidat from './pages/candidat/ProfilCandidat';

import AnnonceForm from './pages/admin/AnnonceForm';
import Annonces from './pages/admin/Annonces';
import Candidats from './pages/admin/Candidats';
import Dashboard from './pages/admin/Dashboard';
import Entretiens from './pages/admin/Entretiens';
import ModeleIA from './pages/admin/ModeleIA';
import ProfilAdmin from './pages/admin/ProfilAdmin';

const AncienneOffre = () => <Navigate to={`/offres/${useParams().id}`} replace />;

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/offres-emploi" element={<Offres />} />
              <Route path="/offres/:id" element={<OffreDetail />} />
              <Route path="/offre_detail/:id" element={<AncienneOffre />} />
              <Route path="/a-propos" element={<APropos />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/connexion" element={<Connexion />} />
              <Route path="/connexion-admin" element={<ConnexionAdmin />} />
            </Route>

            <Route element={<RequireRole role="candidat"><AppLayout role="candidat" /></RequireRole>}>
              <Route path="/offres-candidats" element={<OffresPourMoi />} />
              <Route path="/mes-candidatures" element={<MesCandidatures />} />
              <Route path="/profile-candidat" element={<ProfilCandidat />} />
            </Route>

            <Route element={<RequireRole role="admin"><AppLayout role="admin" /></RequireRole>}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/annonces" element={<Annonces />} />
              <Route path="/ListeDesOffres" element={<Navigate to="/annonces" replace />} />
              <Route path="/cree-offre" element={<AnnonceForm />} />
              <Route path="/modifier-offre/:id" element={<AnnonceForm />} />
              <Route path="/candidats" element={<Candidats />} />
              <Route path="/entretiens" element={<Entretiens />} />
              <Route path="/modele-ia" element={<ModeleIA />} />
              <Route path="/profile-admin" element={<ProfilAdmin />} />
            </Route>

            <Route path="*" element={<PublicLayout />}>
              <Route path="*" element={<Empty title="Page introuvable">Cette page n'existe pas ou a été déplacée.</Empty>} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
