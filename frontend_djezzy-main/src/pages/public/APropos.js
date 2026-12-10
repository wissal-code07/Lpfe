import React from 'react';
import { BrainCircuit, Handshake, Lightbulb, Users } from 'lucide-react';

export default function APropos() {
  return (
    <>
      <div className="page-hero">
        <div className="container">
          <h1>À propos</h1>
          <p>Djezzy, opérateur de télécommunications de référence en Algérie, recrute les talents qui construiront le réseau de demain.</p>
        </div>
      </div>
      <section className="section" style={{ paddingTop: 48 }}>
        <div className="container">
          <div className="grid grid-2" style={{ alignItems: 'center', gap: 48 }}>
            <img src="/Lart_de_la_negociation___10_etapes_pour_reussir_votre_transition_professionnelle.jpg" alt="Équipe Djezzy" style={{ borderRadius: 20, boxShadow: 'var(--shadow-lg)', aspectRatio: '4/3', objectFit: 'cover' }} />
            <div className="stack">
              <h2>Notre plateforme de recrutement</h2>
              <p style={{ color: 'var(--gray-600)', fontSize: 15 }}>
                Cette plateforme centralise les offres d'emploi de toutes nos régions et simplifie chaque étape :
                publication des annonces, candidature en ligne, suivi des dossiers et planification des entretiens.
              </p>
              <p style={{ color: 'var(--gray-600)', fontSize: 15 }}>
                Elle intègre un modèle d'apprentissage automatique (XGBoost) qui estime l'adéquation entre un
                profil et un poste. Ce score aide les recruteurs à prioriser les dossiers ; la décision finale
                reste toujours humaine.
              </p>
            </div>
          </div>
          <div className="grid grid-4" style={{ marginTop: 56 }}>
            {[
              [Users, 'Talents', 'Des équipes diverses dans le Nord, l\'Est et l\'Ouest.'],
              [Lightbulb, 'Innovation', '4G, 5G, services numériques : des projets d\'avenir.'],
              [Handshake, 'Engagement', 'Un accompagnement de la candidature à l\'intégration.'],
              [BrainCircuit, 'Transparence', 'Un score expliqué, facteur par facteur, sans biais d\'âge ni de sexe.'],
            ].map(([Icon, t, d]) => (
              <div className="card feature" key={t}>
                <div className="icon"><Icon /></div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
