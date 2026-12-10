import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from 'axios';
import './css/creeAnonce.css';

function CreeAnnonce() {
  const [formData, setFormData] = useState({
    titre: '',
    description: '',
    region: '',
    departement: '',
    competences: [],
  });

  const [errors, setErrors] = useState({});
  const [departements, setDepartements] = useState([]);
  const [regions, setRegions] = useState([]);
  const [skills, setSkills] = useState([]);
  const richTextEditorRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    axiosInstance.get('http://localhost:8000/api/departements/')
      .then(res => setDepartements(res.data))
      .catch(() => setDepartements([]));

    axiosInstance.get('http://localhost:8000/api/regions/')
      .then(res => setRegions(res.data))
      .catch(() => setRegions([]));
      
    axiosInstance.get('http://localhost:8000/api/competences/')
      .then(res => setSkills(res.data))
      .catch(() => setSkills([]));
  }, []);

  const handleInputChange = (e) => {
    const { name, value, type, selectedOptions } = e.target;
    if (type === 'select-multiple') {
      setFormData(prev => ({
        ...prev,
        [name]: Array.from(selectedOptions, option => parseInt(option.value))
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleDescriptionChange = () => {
    if (richTextEditorRef.current) {
      setFormData(prev => ({
        ...prev,
        description: richTextEditorRef.current.innerHTML
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.titre) newErrors.titre = "Titre requis";
    if (!formData.description) newErrors.description = "Description requise";
    if (!formData.competences || formData.competences.length === 0)
      newErrors.competences = "Compétences requises";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  handleDescriptionChange();

  setTimeout(async () => {
    if (!validateForm()) return;

    try {
      const token = localStorage.getItem("access_token");
      const adminId = localStorage.getItem("admin_id"); // stocké lors du login

      const payload = {
        // id_offre: 1, // généralement généré par le backend, à inclure seulement si nécessaire
        titre: formData.titre,
        description: formData.description,
        date_creation: new Date().toISOString().slice(0, 10), // format YYYY-MM-DD
        admin: parseInt(localStorage.getItem("admin_id")),
        region: formData.region ? parseInt(formData.region) : null,
        departement: formData.departement ? parseInt(formData.departement) : null,
        competences: formData.competences.map(Number)
      };

      const response = await axiosInstance.post("http://localhost:8000/api/offres/", payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log("Offre créée :", response.data);
      alert("Offre créée avec succès !");
      navigate("/ListeDesOffres");
    } catch (error) {
      console.error("Erreur lors de la création de l'offre :", error.response?.data || error.message);
      alert("Erreur lors de la création de l'offre");
    }
  }, 0);
};

  return (
    <div className="main-content">
      <div className="content-wrapper">
        <h1>Créer une nouvelle annonce</h1>
        <form onSubmit={handleSubmit}>
          <div>
            <label>Titre</label>
            <input type="text" name="titre" value={formData.titre} onChange={handleInputChange} />
            {errors.titre && <span className="error">{errors.titre}</span>}
          </div>

          <div>
            <label>Description</label>
            <div
              ref={richTextEditorRef}
              contentEditable
              className="rich-text-editor"
              onInput={handleDescriptionChange}
              style={{ border: '1px solid #ccc', minHeight: '100px', padding: '8px' }}
            ></div>
            {errors.description && <span className="error">{errors.description}</span>}
          </div>

          <div>
            <label>Région</label>
            <select name="region" value={formData.region} onChange={handleInputChange}>
              <option value="">Sélectionner</option>
              {regions.map(reg => (
                <option key={reg.id} value={reg.id}>{reg.nom}</option>
              ))}
            </select>
          </div>

          <div>
            <label>Département</label>
            <select name="departement" value={formData.departement} onChange={handleInputChange}>
              <option value="">Sélectionner</option>
              {departements.map(dep => (
                <option key={dep.id} value={dep.id}>{dep.nom_departement}</option>
              ))}
            </select>
          </div>

          <div>
            <label>Compétences</label>
            <select name="competences" multiple value={formData.competences} onChange={handleInputChange}>
              {skills.map(skill => (
                <option key={skill.id} value={skill.id}>{skill.nom}</option>
              ))}
            </select>
            {errors.competences && <span className="error">{errors.competences}</span>}
          </div>

          <div style={{ marginTop: 20 }}>
            <button type="submit" className="btn btn-primary">Créer</button>
            <button type="button" className="btn btn-cancel" onClick={() => navigate('/ListeDesOffres')} style={{ marginLeft: 10 }}>
              Annuler
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreeAnnonce;
