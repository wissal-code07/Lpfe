import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import './css/style.css';

function Base() {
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
        <Outlet />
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
      {/* <script src="/static/js/main.js"></script> */}
    </>
  );
}

export default Base;
