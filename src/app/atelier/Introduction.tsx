'use client';
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CHAMPS } from '@/lib/atelier/cas';
import { SEUIL } from '@/lib/atelier/corriger';
import { T, TEXTE_VOIX } from './reperes';
import { nb } from './texte';

/* Introduction animée : chaque élément apparaît sur son mot, l'horloge est celle de la voix off.
   Rien ne s'affiche sans la bande-son : l'animation attend le bouton, et une pause fige l'image. */

const img = (nom: string) => `/atelier/img/${nom}.webp`;
const lettre = (i: number) => img(`lettre-${i + 1}`);
const Temps = createContext(0);

type Entree = 'bas' | 'gauche' | 'droite' | 'pop' | 'chute' | 'pivot' | 'fondu';

/** Un élément qui entre à l'instant t. */
function E({ t, par = 'bas', className = '', style, children }: { t: number; par?: Entree; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const on = useContext(Temps) >= t;
  return <div className={`in-e ${on ? `in-on in-${par}` : ''} ${className}`} style={style}>{children}</div>;
}

const Titre = ({ t, children, sous, tSous }: { t: number; children: string; sous?: string; tSous?: number }) => (
  <div className="in-titre">
    <E t={t} par="gauche"><strong>{nb(children)}</strong></E>
    {sous && <E t={tSous ?? t + 0.3} par="fondu"><span>{nb(sous)}</span></E>}
  </div>
);

export function Introduction({ terminer }: { terminer: () => void }) {
  const audio = useRef<HTMLAudioElement>(null);
  const barre = useRef<HTMLElement>(null);
  const [t, setT] = useState(0);
  const [lance, setLance] = useState(false);
  const [joue, setJoue] = useState(false);

  useEffect(() => {
    // Les images sont prêtes avant le mot qui les appelle.
    [...CHAMPS.map((_, i) => lettre(i)), ...['ic-cerveau', 'ic-badge', 'ic-micro', 'ic-ampoule', 'fond'].map(img)]
      .forEach((src) => { new Image().src = src; });
  }, []);

  useEffect(() => {
    if (!joue) return;
    let id = 0;
    const suivre = () => {
      const s = audio.current?.currentTime ?? 0;
      setT(Math.round(s * 20) / 20);
      if (barre.current) barre.current.style.transform = `scaleX(${Math.min(1, s / T.fin)})`;
      id = requestAnimationFrame(suivre);
    };
    suivre();
    return () => cancelAnimationFrame(id);
  }, [joue]);

  const basculer = () => {
    const a = audio.current;
    if (!a) return;
    if (!a.paused) return a.pause();
    a.play().then(() => setLance(true), terminer); // pas de son possible : on passe directement aux situations
  };

  return (
    <section className="in" aria-label="Introduction">
      <audio ref={audio} src="/atelier/audio/introduction-2.mp3" preload="auto" onPlaying={() => setJoue(true)} onWaiting={() => setJoue(false)} onPause={() => setJoue(false)} onEnded={terminer} />
      <p className="at-lu">{TEXTE_VOIX}</p>
      <div className={`in-ecran ${joue ? '' : 'in-pause'}`}>
        {lance ? (
          <Temps.Provider value={t}>
            <div className="in-toile" aria-hidden>
              {SCENES.map(([debut, fin, sombre, Contenu], i) => t >= debut && t < fin + 0.35 && (
                <div key={i} className={`in-scene ${sombre ? 'in-sombre' : ''} ${t >= fin && i < SCENES.length - 1 ? 'in-sort' : ''}`}><Contenu /></div>
              ))}
            </div>
          </Temps.Provider>
        ) : (
          <button className="in-lancer" onClick={basculer}>
            <i><Lecture /></i>
            <strong>{nb("Lancer l'exercice")}</strong>
            <span>{nb('Activez le son. Une minute quinze pour tout comprendre.')}</span>
          </button>
        )}
      </div>
      <div className="in-commandes">
        <button className="in-bouton" onClick={basculer} disabled={!lance} aria-label={joue ? 'Mettre en pause' : 'Reprendre'} title={joue ? 'Pause' : 'Reprendre'}>{joue ? <Pause /> : <Lecture />}</button>
        <div className="in-barre" aria-hidden><i ref={barre} /></div>
        <button className="at-lien" onClick={terminer}>{nb("Passer l'introduction")}</button>
      </div>
    </section>
  );
}

/* 1. À vous de demander */
function Ouverture() {
  return (
    <div className="in-centre">
      <div className="in-lettres">
        {CHAMPS.map((c, i) => <E key={c.id} t={T.methode + i * 0.1} par="chute"><img src={lettre(i)} alt="" /></E>)}
      </div>
      <E t={T.cas} par="pop" className="in-etiquette">Cas pratique</E>
      <div className="in-grand">
        <E t={T.a} par="chute">À</E><E t={T.vous} par="chute">vous</E><E t={T.de} par="chute">de</E>
        <E t={T.demander} par="chute" className="in-accent">demander<b className="in-trait" /></E>
      </div>
    </div>
  );
}

/* 2. Ce qu'on attend : un prompt au format RTCFC */
function Attendu() {
  const lettres = [T.l1, T.l2, T.l3, T.l4, T.l5];
  const noms = [T.n1, T.n2, T.n3, T.n4, T.n5];
  return (
    <>
      <Titre t={T.s2} sous="Rédiger un prompt en respectant le format RTCFC" tSous={T.rediger}>{"Ce qu'on attend de vous"}</Titre>
      <div className="in-trajet">
        <E t={T.attend} par="pop" className="in-acteur"><img src={img('ic-badge')} alt="" /><b>Vous</b></E>
        <div className="in-voie">
          <E t={T.ia} par="fondu" className="in-fil" />
          <E t={T.prompt} par="gauche" className="in-prompt">
            <b>Votre prompt</b>
            {CHAMPS.map((c, i) => (
              <div key={c.id} className="in-ligne">
                <E t={lettres[i]} par="chute"><img src={lettre(i)} alt="" /></E>
                <E t={noms[i]} par="gauche" className="in-nom">{c.nom}</E>
                <E t={noms[i] + 0.2} par="gauche" className="in-trait-texte" style={{ width: `${[17, 24, 27, 15, 21][i]}%` }} />
              </div>
            ))}
          </E>
        </div>
        <E t={T.ia} par="pop" className="in-acteur"><img src={img('ic-cerveau')} alt="" /><b>{nb("L'IA")}</b>
          <E t={T.comprenne} par="pop" className="in-compris">Compris du premier coup</E></E>
      </div>
    </>
  );
}

/* 3. Quatre cas, sans les dévoiler */
function QuatreCas() {
  return (
    <div className="in-centre">
      <div className="in-cartes">{[1, 2, 3, 4].map((n) => <E key={n} t={T.quatre + (n - 1) * 0.16} par="pivot"><strong>{n}</strong></E>)}</div>
      <E t={T.presentes} className="in-phrase">Quatre cas différents</E>
      <E t={T.jouer} par="pop" className="in-etiquette">{nb('À vous de jouer !')}</E>
    </div>
  );
}

const MiniCases = () => <div className="in-mini">{CHAMPS.map((c, i) => <span key={c.id}><img src={lettre(i)} alt="" /><i /></span>)}</div>;
const MiniChat = () => <div className="in-mini in-mini-chat">{CHAMPS.slice(0, 3).map((c) => <span key={c.id}><b>#</b> {c.nom}</span>)}<span><b>#</b> ...</span></div>;

/* 4. Deux niveaux */
function Niveaux() {
  return (
    <>
      <Titre t={T.s5}>Choisissez votre niveau</Titre>
      <div className="in-duo">
        <E t={T.debutant} par="gauche" className="in-panneau"><MiniCases /><strong>Débutant</strong><span>{nb('Vous êtes guidé')}</span></E>
        <E t={T.intermediaire} par="droite" className="in-panneau in-nuit"><MiniChat /><strong>Intermédiaire</strong><span>{nb('Vous êtes aux commandes')}</span></E>
      </div>
    </>
  );
}

/* 5. Mode débutant */
const ESSAI = ['Tu es cadre de santé', "Rédige une note pour l'équipe"];
function Debutant() {
  const quand = [T.role, T.tache, T.contexte, T.format, T.contraintes];
  return (
    <>
      <Titre t={T.s6} sous="Vous êtes guidé : une case par lettre" tSous={T.guide}>Mode débutant</Titre>
      <div className="in-cases">
        {CHAMPS.map((c, i) => (
          <E key={c.id} t={T.cases + i * 0.12} par="gauche" className="in-case">
            <E t={quand[i]} par="pivot" className="in-case-l"><img src={lettre(i)} alt="" /></E>
            <div>
              <E t={quand[i]} par="fondu"><b>{c.nom}</b> <span>{nb(c.question)}</span></E>
              <div className="in-saisie">
                {ESSAI[i] && <E t={T.ecrivez + i * 0.7} par="fondu" className="in-frappe">{nb(ESSAI[i])}</E>}
                {i === 2 && <E t={T.micro} par="fondu" className="in-onde">{Array.from({ length: 26 }, (_, k) => <i key={k} style={{ animationDelay: `${-(k * 37 % 90) / 100}s` }} />)}</E>}
              </div>
            </div>
          </E>
        ))}
        <E t={T.micro} par="pop" className="in-flotte in-flotte-micro"><img src={img('ic-micro')} alt="" /><b>Dictez</b></E>
        <E t={T.pouce} par="pop" className="in-flotte in-flotte-pouce"><img src={img('ic-ampoule')} alt="" /><b>Coup de pouce</b></E>
      </div>
    </>
  );
}

/* 6. Mode intermédiaire */
const BLOC = ['Tu es cadre de santé.', "Rédige une note pour l'équipe.", 'La formation a lieu vendredi.', 'Une page, avec des titres courts.', 'Un ton simple et chaleureux.'];
function Intermediaire() {
  const t = useContext(Temps);
  return (
    <>
      <Titre t={T.s7} sous="Une seule fenêtre, et c'est vous qui placez les dièses" tSous={T.fenetre}>Mode intermédiaire</Titre>
      {t < T.fenetre && <div className={`in-adieu ${t >= T.plus ? 'in-tombe' : ''}`}><MiniCases /></div>}
      <E t={T.fenetre} className="in-fenetre">
        <E t={T.discussion} par="gauche" className="in-bonjour">{nb('Bonjour, que puis-je faire pour vous ?')}</E>
        <div className="in-texte">
          {BLOC.map((x, i) => (
            <div key={x} className={t >= T.dieses + i * 0.32 ? 'in-ouvert' : ''}>
              <p className="in-diese"><b>#</b> {CHAMPS[i].nom}</p>
              <E t={T.redigez + i * 0.42} par="fondu" className="in-frappe">{nb(x)}</E>
            </div>
          ))}
        </div>
      </E>
    </>
  );
}

/* 7. Vous hésitez ? */
function Hesitation() {
  return (
    <>
      <Titre t={T.s8} sous="Le même cas, deux fois : vous mesurez vos progrès" tSous={T.refaites}>Vous hésitez ?</Titre>
      <div className="in-marches">
        <E t={T.commencez} className="in-marche"><em>1</em><MiniCases /><strong>Débutant</strong></E>
        <E t={T.refaites} par="fondu" className="in-fleche"><Fleche /></E>
        <E t={T.inter2} className="in-marche in-marche-2 in-nuit"><em>2</em><MiniChat /><strong>Intermédiaire</strong></E>
      </div>
    </>
  );
}

/* 8. La correction */
function LaCorrection() {
  const t = useContext(Temps);
  const vers = (de: number, a: number, debut: number, duree: number) => de + (a - de) * (1 - (1 - Math.min(1, Math.max(0, (t - debut) / duree))) ** 3);
  const total = Math.round(t < T.dessous ? vers(0, 82, T.note, 1.1) : t < T.recommencez ? vers(82, 61, T.dessous, 0.5) : vers(61, 88, T.recommencez, 0.7));
  const verdict = t < T.valide ? '' : t < T.dessous ? 'Validé' : t < T.ameliorez ? 'Pas encore' : t < T.recommencez + 0.5 ? 'Améliorez' : 'Validé';
  return (
    <>
      <Titre t={T.s9} sous="Une note, un avis, un conseil pour chaque lettre" tSous={T.note}>{"L'IA corrige votre demande"}</Titre>
      <E t={T.envoie} className="in-podium">
        <div className="in-score">
          <E t={T.note} par="pop"><strong>{total}</strong> sur 100</E>
          <div className="in-jauge"><i style={{ width: `${total}%` }} /><E t={T.seuil} par="pop" className="in-seuil" style={{ left: `${SEUIL}%` }}><span>{SEUIL}</span></E></div>
          {verdict && <E key={verdict} t={0} par="pop" className={`in-verdict ${verdict === 'Validé' ? '' : 'in-verdict-non'}`}>{verdict}</E>}
        </div>
        <div className="in-retour">
          <E t={T.avis} par="droite" className="in-avis"><img src={img('ic-cerveau')} alt="" /><div><b>{nb("L'avis de l'IA")}</b><span>{nb('Ce qui est réussi, puis le progrès le plus utile.')}</span></div></E>
          <div className="in-colonnes">{CHAMPS.map((c, i) => <E key={c.id} t={T.conseil + i * 0.16} par="chute"><img src={lettre(i)} alt="" /><span>{c.nom}</span></E>)}</div>
        </div>
      </E>
    </>
  );
}

/* 9. C'est parti */
function Depart() {
  const t = useContext(Temps);
  return (
    <div className="in-centre">
      <E t={T.s10} par="pop" className="in-cadran"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" /><circle cx="60" cy="60" r="52" pathLength={100} strokeDasharray={`${Math.min(100, Math.max(0, (t - T.s10) * 60))} 100`} /></svg><strong>5<small>min</small></strong></E>
      <E t={T.cinq} className="in-etiquette">Par cas</E>
      <E t={T.allez} par="chute" className="in-phrase">Choisissez votre situation</E>
    </div>
  );
}

const SCENES: [number, number, boolean, () => ReactNode][] = [
  [0, T.s2, true, Ouverture], [T.s2, T.s3, false, Attendu], [T.s3, T.s5, true, QuatreCas],
  [T.s5, T.s6, false, Niveaux], [T.s6, T.s7, false, Debutant], [T.s7, T.s8, true, Intermediaire], [T.s8, T.s9, false, Hesitation],
  [T.s9, T.s10, false, LaCorrection], [T.s10, T.fin + 9, true, Depart],
];

const Lecture = () => <svg viewBox="0 0 24 24" aria-hidden><path d="M8 5.2v13.6L19 12z" fill="currentColor" /></svg>;
const Pause = () => <svg viewBox="0 0 24 24" aria-hidden><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" fill="currentColor" /></svg>;
const Fleche = () => <svg viewBox="0 0 120 60" aria-hidden><path d="M6 44C34 16 66 12 100 26M82 10l20 17-24 11" /></svg>;
