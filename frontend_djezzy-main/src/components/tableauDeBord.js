import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './css/tableauBord.css';

function getInitials(nom, prenom) {
  if (!nom && !prenom) return '';
  return (
    (prenom ? prenom[0] : '') +
    (nom ? nom[0] : '')
  ).toUpperCase();
}

function TableauDeBord() {
  const [offers, setOffers] = useState([]);
  const [candidats, setCandidats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);
  const [admin, setAdmin] = useState({ nom: '', prenom: '' });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const token = localStorage.getItem('access');
        // Récupération admin dynamique (à adapter selon ton auth)
        const adminData = JSON.parse(localStorage.getItem('admin')) || { nom: 'Mansouri', prenom: 'Brahim' };
        setAdmin(adminData);

        if (!token) {
          throw new Error('Token manquant, veuillez vous connecter.');
        }

        const headers = {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        };

        const [offersRes, candidatsRes] = await Promise.all([
          axios.get('http://localhost:8000/api/offres/', { headers }),
          axios.get('http://localhost:8000/api/candidatures/', { headers }),
        ]);

        setOffers(offersRes.data.results || offersRes.data);
        setCandidats(candidatsRes.data);
      } catch (err) {
        if (err.response) {
          setError(err.response.data.detail || 'Erreur lors du chargement des données.');
          console.error('Erreur API:', err.response.data);
        } else {
          setError(err.message);
          console.error('Erreur:', err.message);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Statistiques
  const totalOffers = offers.length;
  const withDepartement = offers.filter(o => o.departement !== null).length;
  const withoutDepartement = totalOffers - withDepartement;
  const avgCompetences = totalOffers > 0
    ? (offers.reduce((sum, o) => sum + (o.competences?.length || 0), 0) / totalOffers).toFixed(1)
    : 0;
  const totalCandidats = candidats.length;

  const filteredJobs = offers.filter(job =>
    job.titre && job.titre.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="main-content">Chargement...</div>;

  return (
    <>
      <div className="header">
        <div className="welcome-section">
          <span className="welcome-message">Bienvenue de retour,</span>
          <h1 className="page-title">Tableau de bord</h1>
        </div>
        <div className="user-info">
          <span className="user-name">{admin.prenom} {admin.nom}</span>
          <span className="user-avatar">{getInitials(admin.nom, admin.prenom)}</span>
        </div>
      </div>

      {error && (
        <div style={{ color: 'red', margin: '10px 0' }}>
          Erreur : {error}
        </div>
      )}

      <div className="search-bar">
        <i className="fas fa-search"></i>
        <input
          type="text"
          className="search-input"
          placeholder="Rechercher des annonces, candidats, etc."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="cards">
        <div className="card">
          <div className="card-header">
            <div className="card-icon blue">
              <i className="fas fa-bullhorn"></i>
            </div>
            <div>
              <div className="card-value">{totalOffers}</div>
              <div className="card-label">Offres totales</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-icon green">
              <i className="fas fa-map-marker-alt"></i>
            </div>
            <div>
              <div className="card-value">{withDepartement}</div>
              <div className="card-label">Avec département</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-icon red">
              <i className="fas fa-times-circle"></i>
            </div>
            <div>
              <div className="card-value">{withoutDepartement}</div>
              <div className="card-label">Sans département</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-icon orange">
              <i className="fas fa-layer-group"></i>
            </div>
            <div>
              <div className="card-value">{avgCompetences}</div>
              <div className="card-label">Compétences / offre</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-icon purple">
              <i className="fas fa-user"></i>
            </div>
            <div>
              <div className="card-value">{totalCandidats}</div>
              <div className="card-label">Candidatures réçues</div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="section-title">
          <span>Offres disponibles</span>
          <a href="/ListeDesOffres" className="view-all">
            Voir tout <i className="fas fa-chevron-right"></i>
          </a>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Date de création</th>
              <th>Département</th>
              <th>Compétences</th>
            </tr>
          </thead>
          <tbody>
            {filteredJobs.map(job => (
              <tr key={job.id_offre}>
                <td>{job.titre}</td>
                <td>{job.date_creation}</td>
                <td>{job.departement?.nom_departement || 'Non précisé'}</td>
                <td>{job.competences?.length ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default TableauDeBord;