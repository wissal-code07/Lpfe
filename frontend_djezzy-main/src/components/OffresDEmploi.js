import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import './css/style.css';
import './css/offres.css';

function BaseWithOffresDEmploi() {
  // Offres d'emploi states and logic
  const [offres, setOffres] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get('http://127.0.0.1:8000/api/offres/')
      .then((response) => {
        setOffres(response.data);
        setLoading(false);
      })
      .catch((error) => {
        setError("Erreur lors du chargement des offres.");
        setLoading(false);
        console.error(error);
      });
  }, []);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const filteredOffres = offres.filter((offre) =>
    offre.titre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <header>
        <div className="logo">
          <img src="/Logo_Djezzy_2015-1.png" alt="Logo Djezzy" />
        </div>
        <nav>
          <ul>
            <li><Link to="/">Accueil</Link></li>
            <li><Link to="/offres-emploi">Offres d'emploi</Link></li>
            <li><Link to="/a-propos">A propos</Link></li>
            <li><Link to="/contact">Contact</Link></li>
            <li><Link to="/connexion" className="signup-btn">Espace candidat</Link></li>
            <li><Link to="/connexion-admin" className="signup-btn">Espace admin</Link></li>
          </ul>
        </nav>
      </header>

      <main>
        {/* Bloc offres d'emploi */}
        <div>
          <div className="search-jobs">
            <input
              type="text"
              id="searchInput"
              placeholder="Rechercher une offre..."
              value={searchTerm}
              onChange={handleSearchChange}
            />
          </div>

          <section className="offres">
            <div className="container">
              <h1>Toutes les offres d'emploi</h1>
              {loading ? (
                <p>Chargement des offres...</p>
              ) : error ? (
                <p className="error">{error}</p>
              ) : (
                <div className="offres-grid" id="offresGrid">
                  {filteredOffres.length > 0 ? (
                    filteredOffres.map((offre) => (
                      <div key={offre.id_offre} className="offre-card" data-title={offre.titre}>
                        <h2>{offre.titre}</h2>
                        <p>
                          {offre.description.length > 100
                            ? offre.description.substring(0, 100) + '...'
                            : offre.description}
                        </p>
                        <a href={`/offre_detail/${offre.id_offre}`} className="details-btn">Voir détails</a>
                        <a href={`/postuler_offre/${offre.id_offre}`} className="apply-btn">Postuler</a>
                      </div>
                    ))
                  ) : (
                    <p>Aucune offre disponible.</p>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
        {/* Fin bloc offres d'emploi */}
      </main>

      <footer>
        <div className="footer-container">
          <div className="footer-section">
            <h3>À propos</h3>
            <p>Djezzy Recrutement vous aide à trouver l'emploi de vos rêves grâce à nos offres adaptées à votre profil.</p>
          </div>
          <div className="footer-section">
            <h3>Liens utiles</h3>
            <ul>
              <li><Link to="/">Accueil</Link></li>
              <li><Link to="/offres-emploi">Offres d'emploi</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </div>
          <div className="footer-section">
            <h3>Suivez-nous</h3>
            <div className="social-links">
              <a href=" https://www.facebook.com/djezzy" aria-label="Facebook"><i className="fab fa-facebook"></i></a>
              <a href="https://www.linkedin.com/company/djezzy" aria-label="LinkedIn"><i className="fab fa-linkedin"></i></a>
              <a href="https://www.instagram.com/djezzy.music" aria-label="Instagram"><i className="fab fa-instagram"></i></a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          &copy; 2025 Djezzy Recrutement. Tous droits réservés.
        </div>
      </footer>
    </>
  );
}

export default BaseWithOffresDEmploi;