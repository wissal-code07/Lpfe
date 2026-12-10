import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './css/offres.css';

function OffresCandidats() {
  const [offres, setOffres] = useState([]);
  const [viewMode, setViewMode] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [postulerStatus, setPostulerStatus] = useState({}); // to track postulation status

  // Fetch offres from API

  useEffect(() => {
    const fetchOffres = async () => {
      try {
        const response = await axios.get('http://localhost:8000/api/offres/');
        setOffres(response.data);

        setLoading(false);
      } catch (err) {
        setError('Erreur lors du chargement des offres.');
        setLoading(false);
      }
    };


    fetchOffres();
  }, []);

  const handleViewAllJobs = () => {
    setViewMode('all');
  };

  const handleViewBestOffers = () => {
    setViewMode('best');
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  // POST request to postuler_offre endpoint
 const handlePostuler = async (id_offre) => {
  const token = localStorage.getItem('access') || localStorage.getItem('access_token');
  if (!token) {
    alert("Veuillez vous connecter pour postuler.");
    return;
  }
  try {
    setPostulerStatus((prev) => ({
      ...prev,
      [id_offre]: 'pending'
    }));
    const response = await axios.post(
      `http://localhost:8000/api/users/candidat-viewset/postuler_offre/`,
      { id_offre },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    setPostulerStatus((prev) => ({
      ...prev,
      [id_offre]: 'success'
    }));
  } catch (err) {
    setPostulerStatus((prev) => ({
      ...prev,
      [id_offre]: 'error'
    }));
    if (err.response && err.response.status === 401) {
      alert("Session expirée ou non authentifié. Veuillez vous reconnecter.");
    }
  }
};

  const filteredOffres = offres.filter((offre) =>
    offre.titre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div>Chargement des offres...</div>;
  if (error) return <div>{error}</div>;

  if (loading) {
    return <div>Chargement des offres...</div>;
  }

  if (error) {
    return <div>{error}</div>;
  }

  return (
    <div>
      <div className="job-buttons">
        <button onClick={handleViewAllJobs} className={viewMode === 'all' ? 'active' : ''}>
          Offres d'emplois
        </button>
        <button onClick={handleViewBestOffers} className={viewMode === 'best' ? 'active' : ''}>
          Les meilleurs offres pour vous
        </button>
      </div>

      <div className="search-jobs">
        <input
          type="text"
          id="searchInput"
          placeholder="Rechercher une offre..."
          value={searchTerm}
          onChange={handleSearchChange}
        />
        <button onClick={() => { /* search handled by filtering */ }}>
          Rechercher
        </button>
      </div>

      <section className="offres">
        <div className="container">
          <h1>Toutes les offres d'emploi</h1>
          <div className="offres-grid" id="offresGrid">
            {filteredOffres.length > 0 ? (
              filteredOffres.map((offre) => (
                <div key={offre.id_offre} className="offre-card" data-title={offre.titre}>
                  <h2>{offre.titre}</h2>
                  <p>{offre.description.length > 100 ? offre.description.substring(0, 100) + '...' : offre.description}</p>
                  <a href={`/offre_detail/${offre.id_offre}`} className="details-btn">Voir détails</a>
                  <button
                    className="apply-btn"
                    onClick={() => handlePostuler(offre.id_offre)}
                    disabled={postulerStatus[offre.id_offre] === 'pending' || postulerStatus[offre.id_offre] === 'success'}
                  >
                    {postulerStatus[offre.id_offre] === 'pending'
                      ? 'Envoi en cours...'
                      : postulerStatus[offre.id_offre] === 'success'
                        ? 'Déjà postulé'
                        : postulerStatus[offre.id_offre] === 'error'
                          ? 'Erreur, réessayer'
                          : 'Postuler'
                    }
                  </button>
                </div>
              ))
            ) : (
              <p>Aucune offre disponible.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default OffresCandidats;