import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './css/ListeOffres.css';

function ListeDesOffres({ admin }) {
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [offres, setOffres] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Charger la liste des départements dynamiquement
  useEffect(() => {
    axios.get('http://localhost:8000/api/departements/')
      .then(res => setDepartments(res.data))
      .catch(() => setDepartments([]));
  }, []);

  const fetchOffres = async (params = {}) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("access");
      const response = await axios.get('http://localhost:8000/api/offres/', {
        params: {
          search: params.search !== undefined ? params.search : search,
          department: params.department !== undefined ? params.department : department,
        },
        headers: { Authorization: `Bearer ${token}` }
      });
      setOffres(response.data.results || response.data);
    } catch (error) {
      setOffres([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchOffres();
    // eslint-disable-next-line
  }, []);

  const handleSearchChange = (e) => setSearch(e.target.value);
  const handleDepartmentChange = (e) => setDepartment(e.target.value);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchOffres({ search, department });
  };

  const handleJobAction = async (action, offreId) => {
    const token = localStorage.getItem("access");
    if (action === 'delete') {
      if (window.confirm("Supprimer cette offre ?")) {
        try {
          await axios.delete(`http://localhost:8000/api/offres/${offreId}/`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          fetchOffres();
        } catch (error) {
          alert("Erreur lors de la suppression");
        }
      }
    }
    if (action === 'create') {
      navigate('/cree-offre');
    }
    if (action === 'edit') {
      navigate(`/modifier-offre/${offreId}`);
    }
    // Ajoute ici d'autres actions selon tes besoins (close, open, etc.)
  };

  return (
    <div className="main-content">
      <div className="content-wrapper">
        <div className="header">
          <h1 className="page-title">Gestion des Annonces</h1>
          <div className="user-info">
            <span className="user-name">
              {admin?.nom_admin} {admin?.prenom}
            </span>
            <div className="user-avatar">
              {(admin?.nom_admin?.charAt(0) || '') + (admin?.prenom?.charAt(0) || '')}
            </div>
          </div>
        </div>

        <div className="actions-bar">
          <form onSubmit={handleFilterSubmit}>
            <div className="search-container">
              <i className="fas fa-search"></i>
              <input
                type="text"
                placeholder="Rechercher une offre..."
                value={search}
                onChange={handleSearchChange}
              />
            </div>

            <div className="filter-container">
              <select className="filter-dropdown" value={department} onChange={handleDepartmentChange}>
                <option value="">Tous les départements</option>
                {departments && departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>{dept.nom_departement}</option>
                ))}
              </select>

              <button type="submit" className="btn-filter">
                <i className="fas fa-filter"></i> Filtrer
              </button>
            </div>
          </form>

          <button className="btn btn-primary" onClick={() => handleJobAction('create')}>
            <i className="fas fa-plus"></i> Nouvelle Annonce
          </button>
        </div>

        <div className="jobs-container">
          {loading ? (
            <div>Chargement...</div>
          ) : offres.length > 0 ? (
            offres.map((offre) => {
              const offreId = offre.id_offre || offre.id;
              return (
                <div key={offreId} className="job-card">
                  <div className="job-header">
                    <div>
                      <h3 className="job-title">{offre.titre}</h3>
                      <div className="job-department">{offre.departement?.nom_departement}</div>
                    </div>
                  </div>

                  <div className="job-info">
                    <div className="info-item">
                      <i className="fas fa-map-marker-alt"></i>
                      <span>{offre.region?.nom}</span>
                    </div>
                    <div className="info-item">
                      <i className="fas fa-clock"></i>
                      <span>{offre.type_contrat}</span>
                    </div>
                  </div>

                  <div className="tags-container">
                    {offre.competences && offre.competences.slice(0, 5).map((competence) => (
                      <span key={competence.id} className="tag">{competence.nom}</span>
                    ))}
                    {offre.competences && offre.competences.length > 5 && (
                      <span className="tag">+{offre.competences.length - 5} plus</span>
                    )}
                  </div>

                  <p className="job-description">
                    {offre.description && offre.description.length > 150
                      ? offre.description.substring(0, 150) + '...'
                      : offre.description}
                  </p>

                  <div className="job-meta">
                    <div className="job-stats">
                      <div className="stat-item">
                        <i className="fas fa-calendar-alt"></i>
                        <span>Publié le {offre.date_creation && new Date(offre.date_creation).toLocaleDateString()}</span>
                      </div>
                      <div className="stat-item">
                        <i className="fas fa-user-tie"></i>
                        <span>{offre.candidature_count || 0} candidats</span>
                      </div>
                      <div className="stat-item">
                        <i className="fas fa-eye"></i>
                        <span>{offre.vues || 0} vues</span>
                      </div>
                    </div>
                    <div className="job-actions">
                      <button className="btn-action" title="Modifier" onClick={() => handleJobAction('edit', offreId)}>
                        <i className="fas fa-edit"></i>
                      </button>
                      <button className="btn-action btn-delete-job" title="Supprimer" onClick={() => handleJobAction('delete', offreId)}>
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty-state">
              <i className="fas fa-briefcase"></i>
              <p>Aucune offre trouvée avec les critères sélectionnés</p>
              <button className="btn btn-primary" onClick={() => handleJobAction('create')}>
                <i className="fas fa-plus"></i> Créer une nouvelle annonce
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ListeDesOffres;