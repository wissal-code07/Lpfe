import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './css/candidatsAdmin.css';

function Candidats() {
  const [applications, setApplications] = useState([]);
  const [candidats, setCandidats] = useState([]);
  const [statusChoices] = useState([
    ['en_attente', 'En attente'],
    ['accepte', 'Accepté'],
    ['refuse', 'Refusé'],
    ['entretien', 'Entretien planifié']
  ]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // Pas de token pour candidatures (auth bypassée côté backend)
        const appsRes = await axios.get('http://127.0.0.1:8000/api/candidatures/');

        // Token pour candidats (auth requise)
        const token = localStorage.getItem("access");
        const candidatsRes = await axios.get('http://127.0.0.1:8000/api/users/candidat-viewset/', {
          headers: { Authorization: `Bearer ${token}` }
        });

        // Construire un mapping candidats par id pour faciliter l'affichage
        const candidatsMap = {};
        candidatsRes.data.forEach(c => {
          candidatsMap[c.id] = {
            id: c.id,
            fullName: `${c.user.first_name} ${c.user.last_name}`,
            email: c.user.email,
            photoProfilUrl: c.photo_profil || null
          };
        });

        // Ajouter les infos candidat à chaque candidature
        const enrichedApplications = appsRes.data.map(app => ({
          ...app,
          candidatDetails: candidatsMap[app.candidat] || {
            id: app.candidat,
            fullName: `Candidat ${app.candidat}`,
            email: '',
            photoProfilUrl: null
          },
          statutDisplay: statusChoices.find(s => s[0] === app.statut)?.[1] || app.statut
        }));

        setApplications(enrichedApplications);
        setCandidats(candidatsRes.data);

      } catch (err) {
        console.error(err);
        setError("Erreur lors du chargement des données");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  if (isLoading) return <div className="loading-container"><p>Chargement...</p></div>;
  if (error) return <div className="error-container"><p>{error}</p></div>;

  return (
    <div className="main-content">
      <h1 className="page-title">Candidats</h1>

      <div className="candidates-table">
        <table>
          <thead>
            <tr>
              <th>Candidat</th>
              <th>Date de candidature</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {applications.length > 0 ? (
              applications.map(app => (
                <tr key={app.id}>
                  <td className="candidate-info">
                    <div className="avatar">
                      {app.candidatDetails.photoProfilUrl ? (
                        <img src={app.candidatDetails.photoProfilUrl} alt={app.candidatDetails.fullName} />
                      ) : (
                        <>
                          {app.candidatDetails.fullName.charAt(0)}
                        </>
                      )}
                    </div>
                    <div className="info">
                      <div className="name">{app.candidatDetails.fullName}</div>
                      <div className="email">{app.candidatDetails.email}</div>
                    </div>
                  </td>
                  <td>{app.date_postulation}</td>
                  <td><span className={`status ${app.statut}`}>{app.statutDisplay}</span></td>
                  <td className="actions">
                    {/* Actions à adapter */}
                    <button className="action-btn view" title="Voir profil" onClick={() => window.location.href = `/candidate_profile/${app.candidatDetails.id}`}>
                      <i className="fas fa-eye"></i>
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td colSpan="4" className="no-results">Aucune candidature trouvée.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Candidats;
