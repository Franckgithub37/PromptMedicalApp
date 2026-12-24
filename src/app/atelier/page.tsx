'use client';
import { flushSync } from 'react-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CAS, CHAMPS, EXEMPLES, type Cas, type Champ, type Demande } from '@/lib/atelier/cas';
import { assembler, corriger, corrigerLibre, decouper, SEUIL, type Correction } from '@/lib/atelier/corriger';
import { Dossier } from './Dossier';
import { nb } from './texte';
import { useDictee, type Champ as Cible } from './useDictee';

type Ecran = 'accueil' | 'choix' | 'atelier' | 'resultat';
type Mode = 'debutant' | 'intermediaire';
type Suivi = { demande: Demande; texte: string; essais: number; meilleur: number };

const VIDE: Demande = { role: '', tache: '', contexte: '', format: '', contraintes: '' };
const NEUF: Suivi = { demande: VIDE, texte: '', essais: 0, meilleur: 0 };
const CLE = 'atelier-rtcfc-v2';
const cleSuivi = (cas: string, mode: Mode) => `${cas}:${mode}`;
const lettre = (i: number) => `/atelier/img/lettre-${i + 1}.webp`;

export default function Atelier() {
  const [ecran, setEcran] = useState<Ecran>('accueil');
  const [casId, setCasId] = useState(CAS[0].id);
  const [mode, setMode] = useState<Mode>('debutant');
  const [suivis, setSuivis] = useState<Record<string, Suivi>>({});
  const [resultat, setResultat] = useState<Correction | null>(null);
  const [exemples, setExemples] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const [parle, setParle] = useState(false);
  const cas = CAS.find((c) => c.id === casId) ?? CAS[0];
  const cle = cleSuivi(cas.id, mode);
  const suivi = suivis[cle] ?? NEUF;

  useEffect(() => {
    try { setSuivis(JSON.parse(localStorage.getItem(CLE) || '{}') || {}); } catch { /* stockage bloqué dans certains cadres intégrés */ }
  }, []);

  const modifier = useCallback((id: string, f: (s: Suivi) => Suivi) => {
    setSuivis((tous) => {
      const suite = { ...tous, [id]: f(tous[id] ?? NEUF) };
      try { localStorage.setItem(CLE, JSON.stringify(suite)); } catch { /* idem */ }
      return suite;
    });
  }, []);

  const aller = (e: Ecran) => {
    if (e !== 'choix') audio.current?.pause();
    setEcran(e);
    window.scrollTo({ top: 0 });
  };
  const consigne = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) { a.currentTime = 0; void a.play().catch(() => {}); } else a.pause();
  };

  return (
    <main className={`at-ecran at-ecran-${ecran}`}>
      <audio ref={audio} src="/atelier/audio/intro.mp3" preload="auto" onPlay={() => setParle(true)} onPause={() => setParle(false)} onEnded={() => setParle(false)} />

      {ecran === 'accueil' && <Accueil commencer={() => { aller('choix'); consigne(); }} voirExemples={() => setExemples(true)} />}
      {ecran === 'choix' && <Choix suivis={suivis} parle={parle} consigne={consigne} casId={casId} choisir={setCasId} ouvrir={(m) => { setMode(m); setResultat(null); aller('atelier'); }} />}
      {ecran === 'atelier' && (
        <Etabli
          key={cle} cas={cas} mode={mode} suivi={suivi} modifier={(f) => modifier(cle, f)}
          retour={() => aller('choix')} voirExemples={() => setExemples(true)}
          corrige={(c) => { setResultat(c); aller('resultat'); }}
        />
      )}
      {ecran === 'resultat' && resultat && (
        <Resultat cas={cas} mode={mode} suivi={suivi} c={resultat} reprendre={() => aller('atelier')} autre={() => aller('choix')} />
      )}
      {exemples && <Exemples dieses={ecran === 'atelier' && mode === 'intermediaire'} fermer={() => setExemples(false)} />}
    </main>
  );
}

function Titre({ children, sous }: { children: string; sous: string }) {
  return (
    <header className="at-titre">
      <h1>{nb(children)}</h1>
      <p>{nb(sous)}</p>
    </header>
  );
}

function Bandeau({ mot, children }: { mot: string; children: string }) {
  return <p className="at-bandeau"><b>{mot}</b><span>{nb(children)}</span></p>;
}

function Accueil({ commencer, voirExemples }: { commencer: () => void; voirExemples: () => void }) {
  return (
    <>
      <div className="at-accueil">
        <div>
          <Titre sous="Un dossier en désordre, cinq lettres pour y voir clair.">À vous de demander</Titre>
          <p className="at-chapo">{nb("Vous connaissez la méthode. Il reste à l'utiliser sur une vraie situation : trouver les bonnes informations, laisser les autres, et rédiger une demande que l'IA comprendra du premier coup.")}</p>
          <div className="at-actions">
            <button className="at-pastille" onClick={commencer}>Commencer</button>
            <button className="at-lien" onClick={voirExemples}>Revoir des exemples de prompt</button>
          </div>
        </div>
        <img className="at-hero" src="/atelier/img/hero.webp" alt="" width={881} height={815} />
      </div>
      <ol className="at-plateau">
        {CHAMPS.map((c, i) => (
          <li key={c.id}><img src={lettre(i)} alt="" /><b>{c.nom}</b><span>{nb(c.question)}</span></li>
        ))}
      </ol>
      <Bandeau mot="À RETENIR">{`Votre demande est validée à partir de ${SEUIL} points sur 100. Comptez cinq minutes pour une situation.`}</Bandeau>
    </>
  );
}

function Choix({ suivis, parle, consigne, casId, choisir, ouvrir }: {
  suivis: Record<string, Suivi>; parle: boolean; consigne: () => void;
  casId: string; choisir: (id: string) => void; ouvrir: (m: Mode) => void;
}) {
  const niveaux = useRef<HTMLElement>(null);
  const choisi = CAS.find((c) => c.id === casId) ?? CAS[0];
  const etat = (m: Mode) => {
    const s = suivis[cleSuivi(casId, m)];
    return s?.essais ? `${s.meilleur >= SEUIL ? 'Validé' : 'À reprendre'}, ${s.meilleur}/100` : null;
  };
  const selectionner = (id: string) => {
    choisir(id);
    if (window.innerWidth <= 760) niveaux.current?.scrollIntoView({ behavior: 'smooth' });
  };
  return (
    <>
      <div className="at-ligne">
        <Titre sous="Une seule suffit. Les autres sont là si vous en voulez encore.">Choisissez votre situation</Titre>
        <button className={parle ? 'at-voix at-voix-on' : 'at-voix'} onClick={consigne}>
          <img src="/atelier/img/ic-micro.webp" alt="" />{parle ? 'Arrêter la consigne' : 'Écouter la consigne'}
        </button>
      </div>
      <div className="at-arches">
        {CAS.map((c, i) => {
          const meilleur = Math.max(...(['debutant', 'intermediaire'] as const).map((m) => suivis[cleSuivi(c.id, m)]?.meilleur ?? 0));
          return (
            <button key={c.id} className="at-arche" aria-pressed={c.id === casId} onClick={() => selectionner(c.id)}>
              <span className="at-num">{i + 1}</span>
              <img src={c.image} alt="" />
              <em>{c.etiquette ? `${c.etiquette} : ${c.verbe.toLowerCase()}` : c.verbe}</em>
              <strong>{nb(c.titre)}</strong>
              <span className="at-arche-txt">{nb(c.resume)}</span>
              <span className={meilleur >= SEUIL ? 'at-etat at-etat-ok' : 'at-etat'}>{meilleur >= SEUIL ? 'Validée' : c.id === casId ? 'Sélectionnée' : 'Choisir'}</span>
            </button>
          );
        })}
      </div>
      <section ref={niveaux} className="at-niveaux" aria-label="Votre niveau">
        <h2>Votre niveau pour « {nb(choisi.titre)} »</h2>
        <div>
          <button className="at-niveau" onClick={() => ouvrir('debutant')}>
            <span className="at-mini-cases" aria-hidden>{CHAMPS.map((c, i) => <span key={c.id}><img src={lettre(i)} alt="" /><i /></span>)}</span>
            <span><strong>Débutant</strong>Cinq cases, une par lettre de la méthode. {etat('debutant') && <b>{etat('debutant')}</b>}</span>
            <span className="at-pastille">Commencer</span>
          </button>
          <button className="at-niveau at-niveau-2" onClick={() => ouvrir('intermediaire')}>
            <span className="at-mini-chat" aria-hidden><i># Rôle</i><i># Tâche</i><i># ...</i></span>
            <span><strong>Intermédiaire</strong>Une fenêtre de discussion, et vous placez les dièses. {etat('intermediaire') && <b>{etat('intermediaire')}</b>}</span>
            <span className="at-pastille">Commencer</span>
          </button>
        </div>
      </section>
    </>
  );
}

type ProprietesDemande = {
  cas: Cas; suivi: Suivi; modifier: (f: (s: Suivi) => Suivi) => void;
  voirExemples: () => void; attente: boolean; envoyer: () => void;
};

function Etabli({ mode, retour, corrige, ...p }: Omit<ProprietesDemande, 'attente' | 'envoyer'> & { mode: Mode; retour: () => void; corrige: (c: Correction) => void }) {
  const { cas, suivi, modifier } = p;
  const [attente, setAttente] = useState(false);
  const libre = mode === 'intermediaire';

  const envoyer = async () => {
    setAttente(true);
    let c: Correction;
    try {
      const r = await fetch('/api/atelier/evaluate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(libre ? { cas: cas.id, texte: suivi.texte } : { cas: cas.id, demande: suivi.demande }), signal: AbortSignal.timeout(18000),
      });
      if (!r.ok) throw new Error(String(r.status));
      c = await r.json();
    } catch {
      c = libre ? corrigerLibre(cas, suivi.texte) : corriger(cas, suivi.demande); // sans réseau, la grille intégrée corrige dans le navigateur
    }
    modifier((s) => ({ ...s, essais: s.essais + 1, meilleur: Math.max(s.meilleur, c.total) }));
    corrige(c);
  };

  const Saisie = libre ? Discussion : Cases;
  return (
    <>
      <div className="at-ligne">
        <Titre sous={cas.mission}>{cas.titre}</Titre>
        <button className="at-lien" onClick={retour}>Changer de situation ou de niveau</button>
      </div>
      <div className="at-etabli">
        <section className="at-dossier" aria-label="Le dossier">
          <h2>Le dossier <small>personnes et données fictives</small></h2>
          <Dossier cas={cas} />
        </section>
        <Saisie {...p} attente={attente} envoyer={envoyer} />
      </div>
    </>
  );
}

function BoutonMicro({ cible, nom, dictee }: { cible: Cible; nom: string; dictee: ReturnType<typeof useDictee> }) {
  const ecoute = dictee.ecoute === cible;
  const occupe = !ecoute && Boolean(dictee.ecoute || dictee.transcrit);
  return (
    <button className="at-micro" disabled={occupe} aria-pressed={ecoute} onClick={() => dictee.basculer(cible)}
      aria-label={ecoute ? `Arrêter la dictée, ${nom}` : `Dicter, ${nom}`} title={ecoute ? 'Arrêter' : 'Dicter'}>
      {ecoute ? <Carre /> : <Micro />}
    </button>
  );
}

function EtatDictee({ cible, dictee }: { cible: Cible; dictee: ReturnType<typeof useDictee> }) {
  return (
    <p className="at-note-dictee" role="status">
      {dictee.ecoute === cible && 'Parlez, puis appuyez sur le carré orange.'}
      {dictee.transcrit === cible && 'Transcription en cours...'}
      {dictee.erreur?.champ === cible && nb(dictee.erreur.texte)}
    </p>
  );
}

/** Mode débutant : une case par lettre. */
function Cases({ cas, suivi, modifier, voirExemples, attente, envoyer }: ProprietesDemande) {
  const [indices, setIndices] = useState<Partial<Record<Champ, boolean>>>({});
  const d = suivi.demande;
  const ecrire = (champ: Champ, f: (v: string) => string) =>
    modifier((s) => ({ ...s, demande: { ...s.demande, [champ]: f(s.demande[champ]).slice(0, 1500) } }));
  const dictee = useDictee((cible, t) => { if (cible !== 'libre') ecrire(cible, (v) => (v.trim() ? `${v.trim()} ${t}` : t)); });
  const remplis = CHAMPS.filter((c) => d[c.id].trim()).length;

  return (
    <section className="at-demande" aria-label="Votre demande">
      <div className="at-ligne at-demande-tete">
        <h2>Votre demande</h2>
        <button className="at-lien" onClick={voirExemples}>Exemples de prompt</button>
      </div>
      {CHAMPS.map((c, i) => (
        <div key={c.id} className="at-champ">
          <img src={lettre(i)} alt="" />
          <div>
            <div className="at-champ-tete">
              <label htmlFor={`f-${c.id}`}><b>{c.nom}</b> {nb(c.question)}</label>
              <button className="at-indice" aria-expanded={Boolean(indices[c.id])} onClick={() => setIndices((x) => ({ ...x, [c.id]: !x[c.id] }))}>Coup de pouce</button>
            </div>
            {indices[c.id] && <p className="at-indice-txt">{nb(cas.indices[c.id])}</p>}
            <div className={dictee.ecoute === c.id ? 'at-saisie at-saisie-on' : 'at-saisie'}>
              <textarea
                id={`f-${c.id}`} rows={c.id === 'contexte' ? 5 : 2} maxLength={1500} value={d[c.id]}
                placeholder={dictee.ecoute === c.id ? 'Je vous écoute...' : c.exemple}
                onChange={(e) => { const v = e.target.value; ecrire(c.id, () => v); }}
              />
              <BoutonMicro cible={c.id} nom={c.nom} dictee={dictee} />
            </div>
            <EtatDictee cible={c.id} dictee={dictee} />
          </div>
        </div>
      ))}
      <div className="at-envoi">
        <span>{remplis} case{remplis > 1 ? 's' : ''} sur 5</span>
        <button className="at-pastille" disabled={attente || remplis === 0 || Boolean(dictee.ecoute || dictee.transcrit)} onClick={envoyer}>
          {attente ? 'Correction en cours...' : 'Corriger ma demande'}
        </button>
      </div>
    </section>
  );
}

/** Mode intermédiaire : une fenêtre de discussion, l'apprenant sépare lui-même ses rubriques avec des dièses. */
function Discussion({ cas, suivi, modifier, voirExemples, attente, envoyer }: ProprietesDemande) {
  const zone = useRef<HTMLTextAreaElement>(null);
  const [indice, setIndice] = useState(false);
  const [entree, setEntree] = useState(false);
  const texte = suivi.texte;
  const ecrire = (f: (v: string) => string) => modifier((s) => ({ ...s, texte: f(s.texte).slice(0, 7000) }));
  // « dièse rôle » dicté devient une vraie rubrique.
  const dictee = useDictee((_, t) => ecrire((v) => {
    const mis = t.replace(/[,. ]*\bdi[eè]se\s+(r[oô]le|t[aâ]che|contexte|format|contraintes?)[,.: ]*/gi, (_m, nom: string) => `\n# ${nom[0].toUpperCase()}${nom.slice(1).toLowerCase()}\n`);
    return v.trim() ? `${v.trimEnd()}${mis.startsWith('\n') ? '\n' : ' '}${mis}` : mis.trimStart();
  }));
  const { sections } = decouper(texte);
  const occupe = Boolean(dictee.ecoute || dictee.transcrit);

  const poserDiese = () => {
    const z = zone.current;
    if (!z) return;
    const debut = z.selectionStart;
    const avant = texte.slice(0, debut);
    const ajout = `${!avant ? '' : avant.endsWith('\n\n') ? '' : avant.endsWith('\n') ? '\n' : '\n\n'}# `;
    const fin = z.selectionEnd;
    flushSync(() => ecrire(() => avant + ajout + texte.slice(fin))); // le curseur doit être en place avant la frappe suivante
    z.focus();
    z.setSelectionRange(debut + ajout.length, debut + ajout.length);
  };

  return (
    <section className="at-chat" aria-label="Votre demande">
      <div className="at-chat-tete">
        <h2>Nouvelle discussion</h2>
        <button className="at-lien" onClick={voirExemples}>Exemples de prompt</button>
      </div>
      <div className="at-chat-fil">
        <p className="at-chat-ia">{nb("Bonjour, que puis-je faire pour vous ?")}</p>
        <p className="at-chat-aide">{nb("Écrivez votre demande d'un seul bloc. Ouvrez chaque rubrique par un dièse et son nom, seuls sur leur ligne. À vous de retrouver les cinq.")}</p>
        <button className="at-indice" aria-expanded={indice} onClick={() => setIndice(!indice)}>Coup de pouce</button>
        {indice && <ul className="at-indice-txt">{CHAMPS.filter((c) => !sections.includes(c.id)).map((c) => <li key={c.id}><b># {c.nom}</b> {nb(cas.indices[c.id])}</li>)}{sections.length === 5 && <li>{nb('Vos cinq rubriques sont là. Relisez le dossier une dernière fois avant d\'envoyer.')}</li>}</ul>}
      </div>
      <div className={dictee.ecoute ? 'at-compose at-saisie-on' : 'at-compose'}>
        <label className="at-lu" htmlFor="f-libre">Votre demande</label>
        <textarea
          id="f-libre" ref={zone} rows={9} maxLength={7000} value={texte} placeholder={dictee.ecoute ? 'Je vous écoute...' : 'Écrivez votre demande ici'}
          onChange={(e) => { const v = e.target.value; ecrire(() => v); }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || !window.matchMedia('(pointer: fine)').matches) return;
            e.preventDefault();
            setEntree(true);
          }}
        />
        <div className="at-compose-bas">
          <button className="at-diese" onClick={poserDiese} aria-label="Placer un dièse" title="Placer un dièse">#</button>
          <span className="at-temoins" role="status" aria-label={`${sections.length} rubriques sur 5 repérées`}>
            {CHAMPS.map((c, i) => <img key={c.id} src={lettre(i)} alt="" className={sections.includes(c.id) ? 'at-vu' : undefined} />)}
            <span>{sections.length} sur 5</span>
          </span>
          <BoutonMicro cible="libre" nom="votre demande" dictee={dictee} />
          <button className="at-envoyer" disabled={attente || !texte.trim() || occupe} onClick={envoyer} aria-label="Envoyer ma demande" title="Envoyer"><Fleche /></button>
        </div>
      </div>
      <EtatDictee cible="libre" dictee={dictee} />
      <p className="at-chat-note" role="status">
        {attente ? 'Correction en cours...' : entree ? <>{nb("Dans une vraie discussion, Entrée envoie tout de suite la demande. Pour aller à la ligne : ")}<kbd>Maj</kbd> + <kbd>Entrée</kbd>. Pour envoyer ici, utilisez la flèche.</> : <span className="at-clavier"><kbd>Maj</kbd> + <kbd>Entrée</kbd> pour aller à la ligne.</span>}
      </p>
    </section>
  );
}

/** Retour de secours, quand l'IA n'a pas répondu : le point fort, puis le progrès le plus utile. */
function synthese(c: Correction) {
  const tri = [...CHAMPS].sort((a, b) => c.champs[b.id].note - c.champs[a.id].note);
  const [fort, faible] = [tri[0], tri[tri.length - 1]];
  if (c.alertes.length) return `Avant tout, corrigez ce qui est signalé en orange : ${c.alertes.map((a) => a.titre.toLowerCase()).join(', ')}.`;
  if (c.champs[faible.id].note === 20) return 'Les cinq parties sont solides : tout ce qui guide l\'IA est là. Relisez une dernière fois, puis essayez votre demande dans votre outil.';
  if (c.champs[fort.id].note < 14) return `Tout reste à préciser. Commencez par la partie « ${faible.nom} », avec le dossier sous les yeux.`;
  return `Votre point fort : la partie « ${fort.nom} ». Le progrès le plus utile se trouve dans la partie « ${faible.nom} ».`;
}

function Resultat({ cas, mode, suivi, c, reprendre, autre }: { cas: Cas; mode: Mode; suivi: Suivi; c: Correction; reprendre: () => void; autre: () => void }) {
  const [monte, setMonte] = useState(false);
  const [modele, setModele] = useState(false);
  const [copie, setCopie] = useState('');
  const libre = mode === 'intermediaire';
  useEffect(() => { const t = setTimeout(() => setMonte(true), 60); return () => clearTimeout(t); }, []);
  const piece = (id?: string) => cas.pieces.find((p) => p.id === id)?.titre;
  const debloque = c.valide || suivi.essais >= 2;
  const copier = async () => {
    try { await navigator.clipboard.writeText(libre ? suivi.texte : assembler(suivi.demande)); setCopie('Copiée. Collez-la dans votre IA.'); }
    catch { setCopie('La copie est bloquée ici. Sélectionnez le texte à la main.'); }
  };

  return (
    <>
      <Titre sous={c.valide ? "L'IA a de quoi travailler." : c.alertes.length ? 'Une information du dossier vous a échappé.' : "Il manque encore de quoi guider l'IA."}>
        {c.valide ? 'Demande validée' : c.total >= 50 ? 'Vous y êtes presque' : 'Le dossier a encore des choses à vous dire'}
      </Titre>

      <div className="at-podium">
        <div className="at-score">
          <strong>{c.total}</strong><span>sur 100</span>
          <div className="at-jauge" aria-hidden><i style={{ width: monte ? `${c.total}%` : 0 }} /><u style={{ left: `${SEUIL}%` }} /></div>
          <small>Validation à {SEUIL}</small>
        </div>
        <ol className="at-colonnes">
          {CHAMPS.map((ch, i) => (
            <li key={ch.id}>
              <img src={lettre(i)} alt="" />
              <div className={i % 2 ? 'at-col at-col-o' : 'at-col'} style={{ height: monte ? `${26 + c.champs[ch.id].note * 6}px` : '26px' }}><b>{c.champs[ch.id].note}</b></div>
              <span>{ch.nom}</span>
            </li>
          ))}
        </ol>
      </div>

      {c.alertes.map((a) => (
        <div key={a.titre} className="at-alerte" role="alert">
          <img src="/atelier/img/ic-alerte.webp" alt="" />
          <p><b>{a.titre}</b>{nb(a.texte)} {nb('Tant que ce point reste, la demande ne peut pas être validée.')}</p>
        </div>
      ))}
      <Bandeau mot={c.avis ? "L'AVIS DE L'IA" : 'VOTRE RETOUR'}>{c.avis ?? synthese(c)}</Bandeau>
      {c.dieses && <Bandeau mot="# VOS DIÈSES">{`${c.dieses} Ce point ne change pas votre note.`}</Bandeau>}

      <ul className="at-retours">
        {CHAMPS.map((ch, i) => {
          const n = c.champs[ch.id];
          return (
            <li key={ch.id}>
              <img src={lettre(i)} alt="" />
              <div>
                <h2>{ch.nom} <small>{n.note}/20</small></h2>
                {n.note === 0 && <p>{libre ? nb('Je ne trouve rien pour cette lettre. ') : 'La case est vide. '}{nb(cas.indices[ch.id])}</p>}
                {n.note > 0 && n.retour ? <p>{nb(n.retour)}</p> : n.bravo.length > 0 && <p className="at-bien">{nb(n.bravo.join(' '))}</p>}
                {n.conseil && <p className="at-conseil">{nb(n.conseil)}</p>}
                {n.note > 0 && n.manque.length > 0 && !n.plafond && (
                  debloque ? (
                    <ul>{n.manque.map((m) => <li key={m.texte}>{nb(m.texte)}{piece(m.source) && <span className="at-ou">{piece(m.source)}</span>}</li>)}</ul>
                  ) : (
                    <p className="at-piste">{nb(cas.indices[ch.id])}
                      {[...new Set(n.manque.map((m) => piece(m.source)).filter(Boolean))].map((t) => <span key={t} className="at-ou">{t}</span>)}</p>
                  )
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="at-actions">
        {c.valide ? <button className="at-pastille" onClick={autre}>Essayer une autre situation</button> : <button className="at-pastille" onClick={reprendre}>Améliorer ma demande</button>}
        <button className="at-bouton" onClick={copier}>Copier ma demande</button>
        {debloque && <button className="at-bouton" aria-expanded={modele} onClick={() => setModele(!modele)}>{modele ? 'Masquer la demande possible' : 'Voir une demande possible'}</button>}
        {c.valide ? <button className="at-lien" onClick={reprendre}>Revoir ma demande</button> : <button className="at-lien" onClick={autre}>Changer de situation</button>}
      </div>
      <p className="at-copie" role="status">{copie}</p>
      {modele && <section className="at-modele"><h2>Une demande possible</h2><p>{nb("Ce n'est pas la seule bonne réponse. Comparez surtout ce qu'elle garde, et ce qu'elle laisse de côté.")}</p><Rtcfc d={cas.solution} dieses={libre} /></section>}
      {debloque && cas.sources && <p className="at-methode">Repères médicaux : {cas.sources.map((x, i) => <span key={x.url}>{i > 0 && ' ; '}<a href={x.url} target="_blank" rel="noreferrer">{x.nom}</a></span>)}.</p>}
      {!c.avis && <p className="at-methode">{nb("Correction automatique : elle cherche dans votre texte les informations attendues. Une formulation très inhabituelle peut lui échapper.")}</p>}
    </>
  );
}

function Rtcfc({ d, dieses }: { d: Demande; dieses?: boolean }) {
  return <dl className="at-rtcfc">{CHAMPS.map((c, i) => <div key={c.id}><dt><img src={lettre(i)} alt="" />{dieses && <i>#</i>}{c.nom}</dt><dd>{nb(d[c.id])}</dd></div>)}</dl>;
}

function Exemples({ fermer, dieses }: { fermer: () => void; dieses: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => { ref.current?.showModal(); }, []);
  const e = EXEMPLES[n];
  return (
    <dialog ref={ref} className="at-exemples" aria-label="Exemples de prompt" onClose={fermer} onClick={(ev) => { if (ev.target === ref.current) ref.current?.close(); }}>
      <div className="at-exemples-in">
        <div className="at-ligne"><Titre sous="D'autres sujets que les vôtres : regardez la méthode, pas le texte.">Trois exemples de prompt</Titre>
          <button className="at-lien" onClick={() => ref.current?.close()}>Fermer</button></div>
        <div className="at-onglets">
          {EXEMPLES.map((x, i) => <button key={x.titre} aria-pressed={i === n} onClick={() => setN(i)}>{x.titre}</button>)}
        </div>
        <p className="at-faible"><b>Au lieu de</b>{nb(e.faible)}</p>
        <div className="at-fort"><b>Demandez plutôt</b><Rtcfc d={e.fort} dieses={dieses} /></div>
        <Bandeau mot="POURQUOI">{e.pourquoi}</Bandeau>
      </div>
    </dialog>
  );
}

const Micro = () => <svg viewBox="0 0 24 24" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7" /></svg>;
const Fleche = () => <svg viewBox="0 0 24 24" aria-hidden><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" /></svg>;
const Carre = () => <svg viewBox="0 0 24 24" aria-hidden><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" /></svg>;
