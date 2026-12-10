import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './css/responsable.css';
import { Link } from "react-router-dom";

function Responsable({ id_offre }) {
  const [offre, setOffre] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Vérifie que id_offre est bien défini
    if (!id_offre) {
      setOffre(null);
      setLoading(false);
      return;
    }
    axios.get(`http://localhost:8000/api/offres/${id_offre}/`)
      .then(res => {
        setOffre(res.data);
        setLoading(false);
      })
      .catch(() => {
        setOffre(null);
        setLoading(false);
      });
  }, [id_offre]);

  if (loading) return <div>Chargement...</div>;
  if (!offre) return <div>Offre introuvable ou non sélectionnée.</div>;

  return (
    <>
      {/* Header */}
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
      {/* Fin Header */}

      <div className="main-content">
        <main>
          <div className="container">
            <div className="offer-details">
              <h2>Responsable des Ressources Humaines</h2>
              <p className="location"><strong>Lieu :</strong> Alger, Algérie</p>
              <p className="date"><strong>Date de publication :</strong> 07 Mars 2025</p>

              <h3>Description du poste</h3>
              <p>
                En tant que Responsable des Ressources Humaines, vous serez chargé de gérer et développer les politiques RH de l'entreprise, en veillant à l'amélioration du bien-être des employés et à l'optimisation des performances organisationnelles.
              </p>

              <h3>Missions principales</h3>
              <ul>
                <li>Développer et mettre en œuvre les stratégies RH.</li>
                <li>Superviser le recrutement et la gestion des talents.</li>
                <li>Assurer la gestion administrative et sociale des employés.</li>
                <li>Élaborer des programmes de formation et de développement.</li>
                <li>Gérer les relations sociales et assurer la conformité légale.</li>
              </ul>

              <h3>Profil recherché</h3>
              <ul>
                <li>Bac+5 en Gestion des Ressources Humaines, Droit ou équivalent.</li>
                <li>Expérience de 5 ans minimum en RH.</li>
                <li>Bonne connaissance du droit du travail en Algérie.</li>
                <li>Excellentes compétences en communication et leadership.</li>
              </ul>

              <button className="apply-button">Postuler</button>
            </div>
          </div>
        </main>
      </div>

      {/* Footer */}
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
            <div className="footer-social-links">
              <a href="https://www.facebook.com/djezzy" aria-label="Facebook"><i className="fab fa-facebook"></i></a>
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

export default Responsable;