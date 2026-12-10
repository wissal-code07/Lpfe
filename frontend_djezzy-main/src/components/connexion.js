import React, { useState } from "react";
import axios from "axios";
import "./css/connexion.css";

const Connexion = () => {
  const [step, setStep] = useState("login");
  const [userData, setUserData] = useState({
    username: "",
    nom: "",
    prenom: "",
    email: "",
    telephone: "",
    date_naissance: "",
    sexe: "",
    region: "",
    profession: "",
    adresse: "",
    mot_de_passe: "",
  });

  const [formations, setFormations] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [langues, setLangues] = useState([]);
  const [competences, setCompetences] = useState([]);
  const [langueInput, setLangueInput] = useState("");
  const [langueNiveau, setLangueNiveau] = useState("");
  const [competenceInput, setCompetenceInput] = useState("");
  const [loginData, setLoginData] = useState({ username: "", password: "" });
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);

  // Etats pour la saisie d'une formation
  const [formationInput, setFormationInput] = useState({
    titre: "",
    etablissement: "",
    date_debut: "",
    date_fin: "",
    enCours: false,
  });

  // Etats pour la saisie d'une expérience
  const [experienceInput, setExperienceInput] = useState({
    poste: "",
    entreprise: "",
    date_debut: "",
    date_fin: "",
  });

  // Connexion
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("http://localhost:8000/api/users/login/", {
        username: loginData.username,
        password: loginData.password
      }, {
        headers: { 'Content-Type': 'application/json' }
      });
      if (res.data.access) {
        localStorage.setItem("access", res.data.access);
        localStorage.setItem("refresh", res.data.refresh);
        window.location.href = "/profile-candidat";
      } else {
        alert(res.data.detail || "Nom d'utilisateur ou mot de passe incorrect");
      }
    } catch (err) {
      alert("Erreur de connexion");
      console.error(err);
    }
  };

  // Inscription
<<<<<<< HEAD
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!acceptTerms) {
      alert("Veuillez accepter les termes et conditions.");
      return;
    }
    if (userData.mot_de_passe !== confirmPassword) {
      alert("Les mots de passe ne correspondent pas.");
      return;
    }

    // Conversion des compétences en IDs (si ce sont des IDs, sinon adapter cette ligne)
    const competencesIds = competences.map((c) => Number(c)).filter(Boolean);

    // Utilisation des bons champs et PAS de champ 'candidat'
    const formationsApi = formations.map(f => ({
      titre: f.titre,
      etablissement: f.etablissement,
      date_debut: f.date_debut,
      date_fin: f.enCours ? null : f.date_fin,
    }));

    const experiencesApi = experiences.map(e => ({
      entreprise: e.entreprise,
      poste: e.poste,
      date_debut: e.date_debut,
      date_fin: e.date_fin,
    }));

    const fullData = {
      username: userData.username,
      email: userData.email,
      password: userData.mot_de_passe,
      password2: confirmPassword,
      first_name: userData.prenom,
      last_name: userData.nom,
      date_naissance: userData.date_naissance,
      telephone: userData.telephone,
      adresse: userData.adresse || userData.region,
      formations: formationsApi,
      experiences: experiencesApi,
      langues,
      competences: competencesIds,
    };

    // DEBUG : Affiche le JSON envoyé pour aider à débugger
    // console.log(JSON.stringify(fullData, null, 2));

    try {
      await axios.post("http://localhost:8000/api/users/register/candidat/", fullData, {
        headers: { 'Content-Type': 'application/json' }
      });
      alert("Inscription réussie !");
      setStep("login");
    } catch (err) {
      if (err.response) {
        alert("Erreur d'inscription : " + JSON.stringify(err.response.data));
        console.error("Erreur:", err.response.data);
      } else if (err.request) {
        alert("Erreur d'inscription: Pas de réponse du serveur.");
        console.error("Erreur:", err.request);
      } else {
        alert("Erreur d'inscription: " + err.message);
        console.error("Erreur:", err.message);
      }
    }
  };

  const handleFormationInput = (e) => {
=======
const handleRegister = async (e) => {
  e.preventDefault();
  if (!acceptTerms) {
    alert("Veuillez accepter les termes et conditions.");
    return;
  }
  if (userData.mot_de_passe !== confirmPassword) {
    alert("Les mots de passe ne correspondent pas.");
    return;
  }
  const fullData = {
    username: userData.username,
    email: userData.email,
    password: userData.mot_de_passe,
    password2: confirmPassword, // Ajouté pour la confirmation
    first_name: userData.prenom,
    last_name: userData.nom,
    date_naissance: userData.date_naissance,
    telephone: userData.telephone,
    region: userData.region,
    profession: userData.profession,
    sexe: userData.sexe,
    formations,
    experiences,
    langues,
    competences,
  };

  try {
    await axios.post("http://localhost:8000/api/users/register/candidat/", fullData, {
      headers: { 'Content-Type': 'application/json' }
    });
    // Login automatique après inscription
    const loginRes = await axios.post("http://localhost:8000/api/users/login/", {
      username: userData.username,
      password: userData.mot_de_passe
    }, {
      headers: { 'Content-Type': 'application/json' }
    });
    if (loginRes.data.access) {
      localStorage.setItem("access", loginRes.data.access);
      localStorage.setItem("refresh", loginRes.data.refresh);
      window.location.href = "/profile-candidat";
    } else {
      setStep("login");
      alert("Inscription réussie ! Veuillez vous connecter.");
    }
  } catch (err) {
    alert("Erreur d'inscription");
    console.error(err);
  }
};
const handleFormationInput = (e) => {
>>>>>>> d00f3562d61d95c83c405eb0d1d93c2660740ae8
    const { name, value, type, checked } = e.target;
    setFormationInput({
      ...formationInput,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const ajouterFormation = (e) => {
    e.preventDefault();
    if (
      !formationInput.titre ||
      !formationInput.etablissement ||
      !formationInput.date_debut
    ) {
      alert("Veuillez remplir tous les champs obligatoires (titre, établissement, date début).");
      return;
    }
    setFormations([...formations, formationInput]);
    setFormationInput({
      titre: "",
      etablissement: "",
      date_debut: "",
      date_fin: "",
      enCours: false,
    });
  };

  // Ajout expérience
  const handleExperienceInput = (e) => {
    const { name, value } = e.target;
    setExperienceInput({
      ...experienceInput,
      [name]: value,
    });
  };

  const ajouterExperience = (e) => {
    e.preventDefault();
    if (
      !experienceInput.poste ||
      !experienceInput.entreprise ||
      !experienceInput.date_debut
    ) {
      alert("Veuillez remplir tous les champs obligatoires (poste, entreprise, date début).");
      return;
    }
    setExperiences([...experiences, experienceInput]);
    setExperienceInput({
      poste: "",
      entreprise: "",
      date_debut: "",
      date_fin: "",
    });
  };

  // Ajout langue avec niveau
  const ajouterLangue = () => {
    if (langueInput && langueNiveau) {
      setLangues([...langues, { nom: langueInput, niveau: langueNiveau }]);
      setLangueInput("");
      setLangueNiveau("");
    }
  };

  // Ajout compétence
  const ajouterCompetence = () => {
    if (competenceInput) {
      setCompetences([...competences, competenceInput]);
      setCompetenceInput("");
    }
  };

  const handleNextRegister = (e) => {
    e.preventDefault();
    if (!userData.username || !userData.nom || !userData.prenom || !userData.email || !userData.telephone ||
      !userData.date_naissance || !userData.sexe || !userData.region || !userData.profession ||
      !userData.mot_de_passe || !confirmPassword) {
      alert("Veuillez remplir tous les champs.");
      return;
    }
    if (userData.mot_de_passe !== confirmPassword) {
      alert("Les mots de passe ne correspondent pas.");
      return;
    }
    if (!acceptTerms) {
      alert("Veuillez accepter les termes et conditions.");
      return;
    }
    setStep("formation");
  };


  const renderStep = () => {
    switch (step) {
      case "login":
        return (
          <div className="auth-card login-card">
            <div className="auth-header">
              <h2>Connexion</h2>
              <p>Accédez à votre compte.</p>
            </div>
            <form onSubmit={handleLogin}>
              <div className="input-group">
                <label>Nom d'utilisateur</label>
                <div className="input-field">
                  <i className="fas fa-user"></i>
                  <input
                    type="text"
                    placeholder="Nom d'utilisateur"
                    required
                    value={loginData.username}
                    onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
                  />
                </div>
              </div>
              <div className="input-group">
                <label>Mot de passe</label>
                <div className="input-field">
                  <i className="fas fa-lock"></i>
                  <input
                    type="password"
                    placeholder="Mot de passe"
                    required
                    value={loginData.password}
                    onChange={e => setLoginData({ ...loginData, password: e.target.value })}
                  />
                </div>
              </div>
              <button type="submit" className="auth-btn">Se connecter</button>
            </form>
            <p className="switch-form">Pas encore inscrit ? <a href="#" onClick={() => setStep("register")}>Créer un compte</a></p>
          </div>
        );

      case "register":
        return (
          <div className="auth-card register-card">
            <div className="auth-header">
              <h2>Inscription</h2>
              <p>Créez un compte pour postuler.</p>
            </div>
            <form>
              <div className="form-row">
                <div className="input-group">
                  <label>Nom d'utilisateur</label>
                  <div className="input-field">
                    <i className="fas fa-user"></i>
                    <input
                      type="text"
                      placeholder="Nom d'utilisateur"
                      required
                      value={userData.username}
                      onChange={e => setUserData({ ...userData, username: e.target.value })}
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Nom</label>
                  <div className="input-field">
                    <i className="fas fa-user"></i>
                    <input
                      type="text"
                      placeholder="Nom"
                      required
                      value={userData.nom}
                      onChange={e => setUserData({ ...userData, nom: e.target.value })}
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Prénom</label>
                  <div className="input-field">
                    <i className="fas fa-user"></i>
                    <input
                      type="text"
                      placeholder="Prénom"
                      required
                      value={userData.prenom}
                      onChange={e => setUserData({ ...userData, prenom: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group">
                  <label>Email</label>
                  <div className="input-field">
                    <i className="fas fa-envelope"></i>
                    <input
                      type="email"
                      placeholder="Email"
                      required
                      value={userData.email}
                      onChange={e => setUserData({ ...userData, email: e.target.value })}
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Téléphone</label>
                  <div className="input-field">
                    <i className="fas fa-phone"></i>
                    <input
                      type="tel"
                      placeholder="Téléphone"
                      required
                      value={userData.telephone}
                      onChange={e => setUserData({ ...userData, telephone: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group">
                  <label>Date de naissance</label>
                  <div className="input-field">
                    <i className="fas fa-calendar"></i>
                    <input
                      type="date"
                      required
                      value={userData.date_naissance}
                      onChange={e => setUserData({ ...userData, date_naissance: e.target.value })}
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Sexe</label>
                  <div className="radio-group">
                    <label>
                      <input
                        type="radio"
                        name="sexe"
                        value="homme"
                        checked={userData.sexe === "homme"}
                        onChange={e => setUserData({ ...userData, sexe: e.target.value })}
                      /> Homme
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="sexe"
                        value="femme"
                        checked={userData.sexe === "femme"}
                        onChange={e => setUserData({ ...userData, sexe: e.target.value })}
                      /> Femme
                    </label>
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group">
                  <label>Région</label>
                  <div className="input-field">
                    <i className="fas fa-map-marker-alt"></i>
                    <select
                      required
                      value={userData.region}
                      onChange={e => setUserData({ ...userData, region: e.target.value })}
                    >
                      <option value="">Sélectionner une région</option>
                      <option value="Est">Est</option>
                      <option value="Ouest">Ouest</option>
                      <option value="Nord">Nord</option>
                    </select>
                  </div>
                </div>
                <div className="input-group">
                  <label>Profession</label>
                  <div className="input-field">
                    <i className="fas fa-briefcase"></i>
                    <input
                      type="text"
                      placeholder="Profession"
                      required
                      value={userData.profession}
                      onChange={e => setUserData({ ...userData, profession: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group">
                  <label>Mot de passe</label>
                  <div className="input-field">
                    <i className="fas fa-lock"></i>
                    <input
                      type="password"
                      placeholder="Mot de passe"
                      required
                      value={userData.mot_de_passe}
                      onChange={e => setUserData({ ...userData, mot_de_passe: e.target.value })}
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Confirmer le mot de passe</label>
                  <div className="input-field">
                    <i className="fas fa-lock"></i>
                    <input
                      type="password"
                      placeholder="Confirmer le mot de passe"
                      required
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="checkbox-group">
                <input
                  type="checkbox"
                  id="terms"
                  checked={acceptTerms}
                  onChange={e => setAcceptTerms(e.target.checked)}
                />
                <label htmlFor="terms">J'accepte les termes et conditions</label>
              </div>
              <button type="button" className="auth-btn" onClick={handleNextRegister}>Suivant</button>
            </form>
            <p className="switch-form">Déjà un compte ? <a href="#" onClick={() => setStep("login")}>Se connecter</a></p>
          </div>
        );
      case "formation":
        return (
          <div className="auth-card formation-card" id="formation-card">
            <div className="auth-header"><h2>Formation</h2></div>
            <form>
              <div className="form-row">
                <div className="input-group">
                  <label>Titre</label>
                  <div className="input-field">
                    <i className="fas fa-certificate"></i>
                    <input
                      type="text"
                      name="titre"
                      placeholder="Titre du diplôme/formation"
                      value={formationInput.titre}
                      onChange={handleFormationInput}
                      required
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Établissement</label>
                  <div className="input-field">
                    <i className="fas fa-building"></i>
                    <input
                      type="text"
                      name="etablissement"
                      placeholder="Établissement"
                      value={formationInput.etablissement}
                      onChange={handleFormationInput}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group">
                  <label>Date début</label>
                  <div className="input-field">
                    <i className="fas fa-calendar"></i>
                    <input
                      type="date"
                      name="date_debut"
                      value={formationInput.date_debut}
                      onChange={handleFormationInput}
                      required
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Date fin</label>
                  <div className="input-field">
                    <i className="fas fa-calendar"></i>
                    <input
                      type="date"
                      name="date_fin"
                      value={formationInput.date_fin}
                      onChange={handleFormationInput}
                      disabled={formationInput.enCours}
                    />
                  </div>
                </div>
              </div>
              <div className="checkbox-group">
                <input
                  type="checkbox"
                  id="enCours"
                  name="enCours"
                  checked={formationInput.enCours}
                  onChange={handleFormationInput}
                />
                <label htmlFor="enCours">En cours</label>
              </div>
              <button type="button" onClick={ajouterFormation}>Ajouter une formation</button>
              <div id="formations-container">
                {formations.map((f, i) => (
                  <div key={i}>
                    {f.titre} - {f.etablissement} {f.enCours ? "(En cours)" : ""}
                  </div>
                ))}
              </div>
              <div className="button-group">
                <button type="button" onClick={() => setStep("register")} className="btn">Précédent</button>
                <button type="button" onClick={() => setStep("experience")} className="auth-btn">Suivant</button>
              </div>
            </form>
          </div>
        );

<<<<<<< HEAD
=======
     case "formation":
        return (
          <div className="auth-card formation-card" id="formation-card">
            <div className="auth-header"><h2>Formation</h2></div>
            <form>
              <div className="form-row">
                <div className="input-group">
                  <label>Établissement</label>
                  <div className="input-field">
                    <i className="fas fa-building"></i>
                    <input
                      type="text"
                      name="etablissement"
                      placeholder="Établissement"
                      value={formationInput.etablissement}
                      onChange={handleFormationInput}
                      required
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Niveau d'étude</label>
                  <div className="input-field">
                    <i className="fas fa-university"></i>
                    <input
                      type="text"
                      name="niveau"
                      placeholder="Niveau d'étude"
                      value={formationInput.niveau}
                      onChange={handleFormationInput}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group">
                  <label>Domaine</label>
                  <div className="input-field">
                    <i className="fas fa-briefcase"></i>
                    <input
                      type="text"
                      name="domaine"
                      placeholder="Domaine"
                      value={formationInput.domaine}
                      onChange={handleFormationInput}
                      required
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Spécialité</label>
                  <div className="input-field">
                    <i className="fas fa-briefcase"></i>
                    <input
                      type="text"
                      name="specialite"
                      placeholder="Spécialité"
                      value={formationInput.specialite}
                      onChange={handleFormationInput}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group">
                  <label>Début</label>
                  <div className="input-field">
                    <i className="fas fa-calendar"></i>
                    <input
                      type="date"
                      name="debut"
                      value={formationInput.debut}
                      onChange={handleFormationInput}
                      required
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Fin</label>
                  <div className="input-field">
                    <i className="fas fa-calendar"></i>
                    <input
                      type="date"
                      name="fin"
                      value={formationInput.fin}
                      onChange={handleFormationInput}
                      disabled={formationInput.enCours}
                    />
                  </div>
                </div>
              </div>
              <div className="checkbox-group">
                <input
                  type="checkbox"
                  id="enCours"
                  name="enCours"
                  checked={formationInput.enCours}
                  onChange={handleFormationInput}
                />
                <label htmlFor="enCours">En cours</label>
              </div>
              <button type="button" onClick={ajouterFormation}>Ajouter une formation</button>
              <div id="formations-container">
                {formations.map((f, i) => (
                  <div key={i}>
                    {f.etablissement} - {f.specialite} ({f.niveau}) {f.enCours ? "(En cours)" : ""}
                  </div>
                ))}
              </div>
              <div className="button-group">
                <button type="button" onClick={() => setStep("register")} className="btn">Précédent</button>
                <button type="button" onClick={() => setStep("experience")} className="auth-btn">Suivant</button>
              </div>
            </form>
          </div>
        );

>>>>>>> d00f3562d61d95c83c405eb0d1d93c2660740ae8
      case "experience":
        return (
          <div className="auth-card exper-card" id="exper-card">
            <div className="auth-header"><h2>Expérience</h2></div>
            <form>
              <div className="form-row">
                <div className="input-group">
                  <label>Poste</label>
                  <div className="input-field">
                    <i className="fas fa-building"></i>
                    <input
                      type="text"
                      name="poste"
                      placeholder="Poste occupé"
                      value={experienceInput.poste}
                      onChange={handleExperienceInput}
                      required
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Nom de l'entreprise</label>
                  <div className="input-field">
                    <i className="fas fa-building"></i>
                    <input
                      type="text"
                      name="entreprise"
                      placeholder="Nom de l'entreprise"
                      value={experienceInput.entreprise}
                      onChange={handleExperienceInput}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group">
<<<<<<< HEAD
                  <label>Date début</label>
=======
                  <label>Domaine</label>
                  <div className="input-field">
                    <i className="fas fa-briefcase"></i>
                    <input
                      type="text"
                      name="domaine"
                      placeholder="Domaine d'activité"
                      value={experienceInput.domaine}
                      onChange={handleExperienceInput}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group">
                  <label>Début</label>
>>>>>>> d00f3562d61d95c83c405eb0d1d93c2660740ae8
                  <div className="input-field">
                    <i className="fas fa-calendar"></i>
                    <input
                      type="date"
<<<<<<< HEAD
                      name="date_debut"
                      value={experienceInput.date_debut}
=======
                      name="debut"
                      value={experienceInput.debut}
>>>>>>> d00f3562d61d95c83c405eb0d1d93c2660740ae8
                      onChange={handleExperienceInput}
                      required
                    />
                  </div>
                </div>
                <div className="input-group">
<<<<<<< HEAD
                  <label>Date fin</label>
=======
                  <label>Fin</label>
>>>>>>> d00f3562d61d95c83c405eb0d1d93c2660740ae8
                  <div className="input-field">
                    <i className="fas fa-calendar"></i>
                    <input
                      type="date"
<<<<<<< HEAD
                      name="date_fin"
                      value={experienceInput.date_fin}
=======
                      name="fin"
                      value={experienceInput.fin}
>>>>>>> d00f3562d61d95c83c405eb0d1d93c2660740ae8
                      onChange={handleExperienceInput}
                    />
                  </div>
                </div>
              </div>
              <button type="button" onClick={ajouterExperience}>Ajouter une expérience</button>
              <div id="experiences-container">
                {experiences.map((e, i) => (
                  <div key={i}>
<<<<<<< HEAD
                    {e.poste} - {e.entreprise}
=======
                    {e.poste} - {e.entreprise} ({e.domaine})
>>>>>>> d00f3562d61d95c83c405eb0d1d93c2660740ae8
                  </div>
                ))}
              </div>
              <div className="button-group">
                <button type="button" onClick={() => setStep("formation")} className="btn">Précédent</button>
                <button type="button" onClick={() => setStep("competences")} className="auth-btn">Suivant</button>
              </div>
            </form>
          </div>
        );
<<<<<<< HEAD
=======

      case "competences":
        return (
          <div className="auth-card compet-card" id="competence-card">
            <div className="auth-header"><h2>Compétences</h2></div>
            <form onSubmit={handleRegister}>
              <h3>Langue</h3>
              <div className="form-row langue-block">
                <input
                  type="text"
                  value={langueInput}
                  onChange={(e) => setLangueInput(e.target.value)}
                  placeholder="Langue"
                />
                <select
                  value={langueNiveau}
                  onChange={(e) => setLangueNiveau(e.target.value)}
                  style={{ marginLeft: 8 }}
                >
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                  <option value="B2">B2</option>
                  <option value="C1">C1</option>
                  <option value="C2">C2</option>
                </select>
                <button type="button" onClick={ajouterLangue} style={{ marginLeft: 8 }}>
                  Ajouter une langue
                </button>
              </div>
              <div>
                {langues.map((l, i) => (
                  <div key={i}>{l.nom} - {l.niveau}</div>
                ))}
              </div>

              <h3>Compétences</h3>
              <div className="input-group">
                <input type="text" value={competenceInput} onChange={(e) => setCompetenceInput(e.target.value)} placeholder="Compétence" />
                <button type="button" onClick={ajouterCompetence}>Ajouter</button>
              </div>
              <div className="competences-list">{competences.map((c, i) => <div key={i}>{c}</div>)}</div>

              <div className="button-group">
                <button type="button" className="btn" onClick={() => setStep("experience")}>Précédent</button>
                <button type="submit" className="auth-btn">Envoyer</button>
              </div>
            </form>
          </div>
        );
>>>>>>> d00f3562d61d95c83c405eb0d1d93c2660740ae8

      case "competences":
        return (
          <div className="auth-card compet-card" id="competence-card">
            <div className="auth-header"><h2>Compétences</h2></div>
            <form onSubmit={handleRegister}>
              <h3>Langue</h3>
              <div className="form-row langue-block">
                <input
                  type="text"
                  value={langueInput}
                  onChange={(e) => setLangueInput(e.target.value)}
                  placeholder="Langue"
                />
                <select
                  value={langueNiveau}
                  onChange={(e) => setLangueNiveau(e.target.value)}
                  style={{ marginLeft: 8 }}
                >
                  <option value="">Niveau</option>
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                  <option value="B2">B2</option>
                  <option value="C1">C1</option>
                  <option value="C2">C2</option>
                </select>
                <button type="button" onClick={ajouterLangue} style={{ marginLeft: 8 }}>
                  Ajouter une langue
                </button>
              </div>
              <div>
                {langues.map((l, i) => (
                  <div key={i}>{l.nom} - {l.niveau}</div>
                ))}
              </div>

              <h3>Compétences</h3>
              <div className="input-group">
                <input
                  type="text"
                  value={competenceInput}
                  onChange={(e) => setCompetenceInput(e.target.value)}
                  placeholder="Compétence"
                />
                <button type="button" onClick={ajouterCompetence}>Ajouter</button>
              </div>
              <div className="competences-list">{competences.map((c, i) => <div key={i}>{c}</div>)}</div>

              <div className="button-group">
                <button type="button" className="btn" onClick={() => setStep("experience")}>Précédent</button>
                <button type="submit" className="auth-btn">Envoyer</button>
              </div>
            </form>
          </div>
        );
      default:
        return null;
    }
  };

  return <section className="auth-section">{renderStep()}</section>;
};

export default Connexion;