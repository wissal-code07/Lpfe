import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Base from './components/base';
import Base1 from './components/base1';
import Base2 from './components/base2';
import Home from './components/home';
import APropos from './components/APropos';
import Contact from './components/contact';
import Connexion from './components/connexion';
import ConnexionAdmin from './components/connexionAdmin';
import OffresDEmploi from './components/OffresDEmploi';
import AdminProfile from './components/adminProfile';
import CandidatProfil from './components/candidatProfil';
import ListeDesOffres from './components/ListeDesOffres';
import CreeAnnonce from './components/CreeAnnonce';
import Responsable from './components/Responsable';
import MesCandidats from './components/mesCandidats';
import OffresCandidats from './components/offresCandidats';
import Candidats from './components/candidats';
import Entretient from './components/Entretient';
import TableauDeBord from './components/tableauDeBord';
 
function App() {
  return (
    <Router>
      <Routes>
        {/* Pages publiques */}

       <Route path="/offre_detail/:id" element={<Responsable />} />
       <Route path="/offres-emploi" element={<OffresDEmploi />} />

        <Route element={<Base />}>

          <Route path="/" element={<Home />} />
          
          <Route path="/a-propos" element={<APropos />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/connexion-admin" element={<ConnexionAdmin />} />
        </Route>

        {/* Pages candidat */}
        <Route element={<Base1 />}>
          <Route path="/offres-candidats" element={<OffresCandidats />} />
          <Route path="/profile-candidat" element={<CandidatProfil />} />
          <Route path="/mes-candidatures" element={<MesCandidats />} />
        </Route>
        {/* Pages admin */}
        <Route element={<Base2 />}>
          <Route path="/profile-admin" element={<AdminProfile />} />
          <Route path="/ListeDesOffres" element={<ListeDesOffres />} />
          <Route path="/cree-offre" element={<CreeAnnonce />} />
          <Route path="/modifier-offre/:id" element={<CreeAnnonce />} />

          <Route path="/candidats" element={<Candidats />} />
          <Route path="/entretiens" element={<Entretient />} />
          <Route path="/dashboard" element={<TableauDeBord />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
