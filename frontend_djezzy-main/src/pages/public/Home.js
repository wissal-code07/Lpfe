import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BrainCircuit, Gauge, MapPin, Search, ShieldCheck, Sparkles, Target } from 'lucide-react';
import { useApi } from '../../components/ui';
import OffreCard from '../../components/OffreCard';
import { ScoreRing } from '../../components/Score';

export default function Home() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const { data: offres } = useApi('/offres/');

  const rechercher = (e) => {
    e.preventDefault();
    navigate(`/offres-emploi${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <div className="eyebrow"><span>Nouveau</span> Recommandations par intelligence artificielle</div>
            <h1>Construisez votre carrière <em>chez Djezzy</em></h1>
            <p className="lead">
              Découvrez nos opportunités partout en Algérie. Notre moteur de recommandation analyse votre
              profil et vous indique les postes qui vous correspondent le mieux.
            </p>
            <form className="hero-search" onSubmit={rechercher}>
              <div className="input-icon" style={{ flex: 1 }}>
                <Search />
                <input className="input" placeholder="Poste, compétence, mot-clé…" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <button className="btn btn-primary btn-lg">Rechercher</button>
            </form>
            <div className="hero-stats">
              <div><strong>{offres ? offres.length : '—'}</strong><span>offres ouvertes</span></div>
              <div><strong>3</strong><span>régions</span></div>
              <div><strong>4 000+</strong><span>collaborateurs</span></div>
            </div>
          </div>
          <div className="hero-visual">
            <img src="/images_1.jpeg" alt="Collaborateur Djezzy" />
            <div className="hero-float f1">
              <ScoreRing score={86} size={46} />
              <div><b>Excellent profil</b><div className="muted small">pour « Ingénieur réseaux »</div></div>
            </div>
            <div className="hero-float f2">
              <span className="stat-icon" style={{ width: 36, height: 36, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'var(--red-50)', color: 'var(--primary)' }}><MapPin size={18} /></span>
              <div><b>Nord · Est · Ouest</b><div className="muted small">Postes dans tout le pays</div></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="kicker">Pourquoi postuler ici</div>
            <h2>Un recrutement plus juste et plus rapide</h2>
            <p>La plateforme met en relation votre parcours et les besoins de nos équipes, de manière transparente.</p>
          </div>
          <div className="grid grid-3">
            <div className="card feature">
              <div className="icon"><Target /></div>
              <h3>Des offres qui vous ressemblent</h3>
              <p>Vos compétences, votre expérience et votre formation sont comparées à chaque poste pour vous proposer les plus pertinents.</p>
            </div>
            <div className="card feature">
              <div className="icon"><Gauge /></div>
              <h3>Un score d'adéquation expliqué</h3>
              <p>Pour chaque offre, voyez votre score, les compétences qui correspondent et celles à développer.</p>
            </div>
            <div className="card feature">
              <div className="icon"><ShieldCheck /></div>
              <h3>Une évaluation équitable</h3>
              <p>Le modèle n'utilise ni l'âge ni le sexe : seuls vos compétences et votre parcours comptent.</p>
            </div>
          </div>
        </div>
      </section>

      {offres?.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="row-between" style={{ marginBottom: 24 }}>
              <div>
                <h2>Offres récentes</h2>
                <p className="muted" style={{ marginTop: 6 }}>Les dernières opportunités publiées par nos équipes.</p>
              </div>
              <Link to="/offres-emploi" className="btn btn-secondary">Toutes les offres <ArrowRight /></Link>
            </div>
            <div className="grid grid-3">
              {offres.slice(0, 6).map((o) => <OffreCard key={o.id_offre} offre={o} />)}
            </div>
          </div>
        </section>
      )}

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <div className="kicker">Comment ça marche</div>
            <h2>Trois étapes pour nous rejoindre</h2>
          </div>
          <div className="grid grid-3 steps">
            <div className="card step"><h3>Créez votre profil</h3><p>Formation, expériences, langues et compétences : quelques minutes suffisent.</p></div>
            <div className="card step"><h3>Découvrez vos recommandations</h3><p>Les offres sont classées selon votre score d'adéquation, avec les raisons.</p></div>
            <div className="card step"><h3>Postulez et suivez</h3><p>Suivez l'avancement de vos candidatures et vos entretiens depuis votre espace.</p></div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Prêt à faire le premier pas ?</h2>
              <p>Créez votre profil et découvrez les postes faits pour vous.</p>
            </div>
            <div className="row wrap">
              <Link to="/connexion?inscription=1" className="btn btn-primary btn-lg"><Sparkles /> Créer mon profil</Link>
              <Link to="/a-propos" className="btn btn-secondary btn-lg"><BrainCircuit /> En savoir plus</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
