import React, { useState } from 'react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import { Alert, Field } from '../../components/ui';

export default function Contact() {
  const [form, setForm] = useState({ nom: '', email: '', sujet: '', message: '' });
  const [envoye, setEnvoye] = useState(false);
  const maj = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const envoyer = (e) => {
    e.preventDefault();
    // Ouvre le client de messagerie : aucun envoi côté serveur n'est configuré.
    const corps = encodeURIComponent(`${form.message}\n\n— ${form.nom} (${form.email})`);
    window.location.href = `mailto:recrutement@djezzy.dz?subject=${encodeURIComponent(form.sujet)}&body=${corps}`;
    setEnvoye(true);
  };

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <h1>Contact</h1>
          <p>Une question sur une offre ou sur votre candidature ? Écrivez-nous.</p>
        </div>
      </div>
      <div className="container" style={{ padding: '32px 24px' }}>
        <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,2fr)', gap: 24 }}>
          <div className="stack">
            {[[Mail, 'E-mail', 'recrutement@djezzy.dz'], [Phone, 'Téléphone', '+213 (0)770 00 00 00'], [MapPin, 'Siège', 'Alger, Algérie']].map(([Icon, t, v]) => (
              <div className="card card-body row" key={t}>
                <span className="stat-icon" style={{ width: 40, height: 40, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'var(--red-50)', color: 'var(--primary)' }}><Icon size={18} /></span>
                <div><div className="muted small">{t}</div><b>{v}</b></div>
              </div>
            ))}
          </div>
          <form className="card card-body stack" onSubmit={envoyer}>
            {envoye && <Alert type="success">Votre messagerie s'est ouverte avec le message prérempli.</Alert>}
            <div className="grid grid-2">
              <Field label="Nom complet"><input className="input" name="nom" required value={form.nom} onChange={maj} /></Field>
              <Field label="E-mail"><input className="input" type="email" name="email" required value={form.email} onChange={maj} /></Field>
            </div>
            <Field label="Sujet"><input className="input" name="sujet" required value={form.sujet} onChange={maj} /></Field>
            <Field label="Message"><textarea className="textarea" name="message" rows={6} required value={form.message} onChange={maj} /></Field>
            <div><button className="btn btn-primary"><Send /> Envoyer</button></div>
          </form>
        </div>
      </div>
    </>
  );
}
