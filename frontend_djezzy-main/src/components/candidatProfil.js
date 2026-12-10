import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './css/candidatP.css';

function CandidatProfil() {
  const [candidat, setCandidat] = useState(null);
  const [competences, setCompetences] = useState([]);
  const [formations, setFormations] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [regions, setRegions] = useState([]);
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    date_naissance: '',
    telephone: '',
    email: '',
    profession: '',
    description: '',
    sexe: '',
    competences: '',
    specialite: '',
    region: '',
    photo_profil: '',
  });

  // Récupérer la liste des régions pour le formulaire
  useEffect(() => {
    const fetchRegions = async () => {
      try {
        const response = await axios.get('http://localhost:8000/api/regions/');
        setRegions(response.data);
      } catch (error) {
        console.error('Erreur lors du chargement des régions', error);
      }
    };
    fetchRegions();
  }, []);

  // Récupérer le profil candidat à l'initialisation
  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem("access");
      try {
        const response = await axios.get(
          "http://localhost:8000/api/users/candidat-viewset/profile/",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setCandidat(response.data);
        setCompetences(response.data.competences || []);
        setFormations(response.data.formations || []);
        setExperiences(response.data.experiences || []);
        setFormData({
          nom: response.data.nom || '',
          prenom: response.data.prenom || '',
          date_naissance: response.data.date_naissance || '',
          telephone: response.data.telephone || '',
          email: response.data.email || '',
          profession: response.data.profession || '',
          description: response.data.description || '',
          sexe: response.data.sexe || '',
          competences: response.data.competences || '',
          specialite: response.data.specialite || '',
          region: response.data.region ? response.data.region.id : '', // Pour le select
          photo_profil: response.data.photo_profil || '',
        });
      } catch (error) {
        console.error("Erreur lors du chargement du profil", error);
      }
    };
    fetchProfile();
  }, []);

  if (!candidat) {
    return <div>Chargement du profil...</div>;
  }

  const updateProfile = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("access");
    try {
      await axios.put(
        "http://localhost:8000/api/users/candidat-viewset/update_profile/",
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Profil mis à jour !");
      closeModal();
      window.location.reload();
    } catch (error) {
      alert("Erreur lors de la mise à jour du profil");
      console.error(error);
    }
  };

  return (
    <>
      <link rel="stylesheet" href="/static/css/candidatP.css" />
      <div className="container">
        <div className="profile-container">
          {/* Sidebar */}
          <div className="profile-sidebar">
            <div className="profile-photo">
              <img id="currentProfilePhoto" src={candidat.photo_profil_url} alt="Photo de profil" />
            </div>
            <button className="modify-profile-btn" onClick={updateProfile}>Modifier le profil</button>

            <div className="contact">
              <h3>Contacts</h3>
              <div className="contact-item">
                <i className="fas fa-phone"></i>
                <span>{candidat.telephone}</span>
              </div>
              <div className="contact-item">
                <i className="fas fa-envelope"></i>
                <span>{candidat.email}</span>
              </div>
            </div>

            <div className="languages">
              <h3>Langues</h3>
              {candidat.candidatlangue_set && candidat.candidatlangue_set.map((candidatLangue, index) => (
                <div className="language-item" key={index}>
                  <span>{candidatLangue.langue.nom}:</span>
                  <span>{candidatLangue.get_niveau_display}</span>
                </div>
              ))}
            </div>

            <div className="skills">
              <h3>Compétences</h3>
              <div className="skills-container">
                {competences && competences.map((competence, index) => (
                  <span className="skill-tag" key={index}>
                    {competence.nom || competence}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Main Profile Content */}
          <div className="profile-main">
            <div className="profile-header">
              <h2>{candidat.nom} {candidat.prenom}</h2>
              <div className="profile-job">{candidat.profession}</div>
              <p className="profile-description">{candidat.description}</p>
            </div>

            <h3 className="section-title">Informations Personnelles</h3>
            <div className="profile-info">
              <div className="profile-info-item"><label>Nom:</label><span>{candidat.nom}</span></div>
              <div className="profile-info-item"><label>Prénom:</label><span>{candidat.prenom}</span></div>
              <div className="profile-info-item"><label>Région:</label>
                <span>{candidat.region && candidat.region.nom ? candidat.region.nom : ''}</span>
              </div>
              <div className="profile-info-item"><label>Date de naissance:</label><span>{candidat.date_naissance}</span></div>
              <div className="profile-info-item"><label>Sexe:</label><span>{candidat.sexe}</span></div>
              <div className="profile-info-item"><label>Spécialité:</label><span>{candidat.specialite}</span></div>
            </div>

            <h3 className="section-title">Formation Académique</h3>
            {formations && formations.map((formation, index) => (
              <div className="formation-item" key={index}>
                <div className="formation-icon"><i className="fas fa-graduation-cap"></i></div>
                <div className="formation-details">
                  <h4>{formation.titre}</h4>
                  <p>{formation.etablissement}</p>
                  <p>{formation.date_debut} - {formation.date_fin}</p>
                </div>
              </div>
            ))}

            <h3 className="section-title">Expérience Professionnelle</h3>
            {experiences && experiences.map((exp, index) => (
              <div className="experience-item" key={index}>
                <h3 className="experience-title">{exp.poste}</h3>
                <div className="experience-company">
                  <i className="fas fa-building"></i> <span>{exp.entreprise}</span>
                </div>
                <div className="experience-date">
                  <i className="fas fa-calendar-alt"></i>
                  <span>{exp.date_debut} - {exp.date_fin}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal de modification de profil */}
      {isModalOpen && (
        <div id="profileModal" className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Modifier le Profil</h3>
              <span className="close-btn" onClick={closeModal}>&times;</span>
            </div>

            <form id="profileForm" onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>Nom</label>
                  <input type="text" name="nom" value={formData.nom} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label>Prénom</label>
                  <input type="text" name="prenom" value={formData.prenom} onChange={handleChange} />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Date de naissance</label>
                  <input type="date" name="date_naissance" value={formData.date_naissance} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label>Téléphone</label>
                  <input type="tel" name="telephone" value={formData.telephone} onChange={handleChange} />
                </div>
              </div>

              <div className="form-group">
                <label>Email</label>
                <input type="email" name="email" value={formData.email} onChange={handleChange} />
              </div>

              <div className="form-group">
                <label>Poste actuel</label>
                <input type="text" name="profession" value={formData.profession} onChange={handleChange} />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea name="description" rows="4" value={formData.description} onChange={handleChange}></textarea>
              </div>

              <div className="form-group">
                <label>Région</label>
                <select name="region" value={formData.region} onChange={handleChange}>
                  <option value="">Sélectionner une région</option>
                  {regions.map(region => (
                    <option key={region.id} value={region.id}>{region.nom}</option>
                  ))}
                </select>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-cancel" onClick={closeModal}>Annuler</button>
                <button type="submit" className="btn btn-save">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default CandidatProfil;