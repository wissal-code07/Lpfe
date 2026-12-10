import React, { useState } from 'react';
import './css/connexion.css';
import axiosInstance from 'axios';

function ConnexionAdmin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

 const handleLogin = (e) => {
  e.preventDefault();
  axiosInstance.post('http://localhost:8000/api/users/admin/login/', {
    email_admin: email,
    password: password
  }, {
    headers: { 'Content-Type': 'application/json' }
  })
  .then((response) => {
  console.log("Réponse de l'API :", response);
  // Affiche tout le contenu pour vérifier les champs
  if (response.status === 200 || response.status === 201) {
    localStorage.setItem("access_token", response.data.access);
    localStorage.setItem("refresh_token", response.data.refresh);
    // Stocke l'id user (clé étrangère de l'admin)
    if (response.data.admin_id) {
      localStorage.setItem("admin_id", response.data.admin_id);
      console.log("ID Admin (admin_id):", response.data.admin_id);
    } else if (response.data.id) {
      // fallback si c'est id
      localStorage.setItem("admin_id", response.data.id);
      console.log("ID Admin:", response.data.id);
    }
    window.location.href = "/dashboard";
    } else {
      alert('Erreur lors de la connexion. Statut inattendu : ' + response.status);
    }
  })
  .catch((error) => {
    console.error('Erreur lors de la connexion:', error);
    alert('Erreur lors de la connexion. Veuillez vérifier vos identifiants.');
  });
};


  return (
    <section className="auth-section">
      <div className="auth-card login-card" id="login-card">
        <div className="auth-header">
          <h2>Connexion</h2>
          <p>Accédez à votre compte Admin.</p>
        </div>
        <form onSubmit={handleLogin}>
          <div className="input-group">
            <label>Email</label>
            <div className="input-field">
              <i className="fas fa-envelope"></i>
              <input
                type="email"
                placeholder="Entrez votre email"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </div>
          </div>
          <div className="input-group">
            <label>Mot de passe</label>
            <div className="input-field">
              <i className="fas fa-lock"></i>
              <input
                type="password"
                placeholder="Entrez votre mot de passe"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="auth-btn">Se connecter</button>
        </form>
        <div className="forgot-password">
          <p>Mot de passe oublié ? Contacter l'entreprise</p>
        </div>
      </div>
    </section>
  );
}

export default ConnexionAdmin;