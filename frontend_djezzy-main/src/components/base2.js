import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './css/styleA.css';

function Base2() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    const refreshToken = localStorage.getItem('refresh');
    try {
      if (refreshToken) {
        await axios.post('http://localhost:8000/api/users/logout/', {
          refresh_token: refreshToken,
        });
      }
    } catch (error) {
      // Optionally handle error
    } finally {
      localStorage.removeItem('access');
      localStorage.removeItem('refresh');
      navigate('/connexion-admin');
    }
  };

  return (
    <>
      <aside className="sidebar">
        <div className="brand">
          <img src="/Logo_Djezzy_2015-1.png" alt="Logo Djezzy" />
          <div className="brand-text">Djezzy Recrutement</div>
        </div>
        <nav className="sidebar-menu">
          <div className="menu-title">Général</div>

          <Link to="/dashboard" className="menu-item">

            <i className="fas fa-chart-line"></i>
            <span>Tableau de bord</span>
          </Link>
          <Link to="/ListeDesOffres" className="menu-item">
            <i className="fas fa-bullhorn"></i>
            <span>Annonces</span>
          </Link>
          <Link to="/candidats" className="menu-item">
            <i className="fas fa-user-tie"></i>
            <span>Candidats</span>
          </Link>
          <Link to="/entretiens" className="menu-item">
            <i className="fas fa-calendar-check"></i>
            <span>Entretiens</span>
          </Link>

          
          <button
          className="menu-item"
          onClick={() => {
            // Suppression des tokens et redirection vers la page de connexion
            localStorage.removeItem("access_token");
            localStorage.removeItem("refresh_token");
            localStorage.removeItem("admin_id");
            window.location.href = "/"; // ou "/login" selon ta route de connexion
          }}
        >
          <i className="fas fa-sign-out-alt"></i>
          <span>Déconnexion</span>
        </button>

        </nav>
      </aside>
      <div className="main-content">
        <Outlet />
      </div>
    </>
  );
}

export default Base2;