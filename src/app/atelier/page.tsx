'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CAS, CHAMPS, EXEMPLES, type Cas, type Champ, type Demande } from '@/lib/atelier/cas';
import { assembler, corriger, SEUIL, type Correction } from '@/lib/atelier/corriger';
import { Dossier } from './Dossier';
import { nb } from './texte';
import { useDictee } from './useDictee';

type Ecran = 'accueil' | 'choix' | 'atelier' | 'resultat';
type Suivi = { demande: Demande; essais: number; meilleur: number };

const VIDE: Demande = { role: '', tache: '', contexte: '', format: '', contraintes: '' };
const NEUF: Suivi = { demande: VIDE, essais: 0, meilleur: 0 };
const CLE = 'atelier-rtcfc-v1';
const lettre = (i: number) => `/atelier/img/lettre-${i + 1}.webp`;

export default function Atelier() {
  const [ecran, setEcran] = useState<Ecran>('accueil');
  const [casId, setCasId] = useState(CAS[0].id);
  const [suivis, setSuivis] = useState<Record<string, Suivi>>({});
  const [resultat, setResultat] = useState<Correction | null>(null);
  const [exemples, setExemples] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const [parle, setParle] = useState(false);
  const cas = CAS.find((c) => c.id === casId) ?? CAS[0];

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
      {ecran === 'choix' && <Choix suivis={suivis} parle={parle} consigne={consigne} choisir={(id) => { setCasId(id); setResultat(null); aller('atelier'); }} />}
      {ecran === 'atelier' && (
        <Etabli
          key={cas.id} cas={cas} suivi={suivis[cas.id] ?? NEUF} modifier={modifier}
          retour={() => aller('choix')} voirExemples={() => setExemples(true)}
          corrige={(c) => { setResultat(c); aller('resultat'); }}
        />
      )}
      {ecran === 'resultat' && resultat && (
        <Resultat cas={cas} suivi={suivis[cas.id] ?? NEUF} c={resultat} reprendre={() => aller('atelier')} autre={() => aller('choix')} />
      )}
      {exemples && <Exemples fermer={() => setExemples(false)} />}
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

function Choix({ suivis, parle, consigne, choisir }: { suivis: Record<string, Suivi>; parle: boolean; consigne: () => void; choisir: (id: string) => void }) {
  return (
    <>
      <div className="at-ligne">
        <Titre sous="Une seule suffit. Les deux autres sont là si vous en voulez encore.">Choisissez votre situation</Titre>
        <button className={parle ? 'at-voix at-voix-on' : 'at-voix'} onClick={consigne}>
          <img src="/atelier/img/ic-micro.webp" alt="" />{parle ? 'Arrêter la consigne' : 'Écouter la consigne'}
        </button>
      </div>
      <div className="at-arches">
        {CAS.map((c, i) => {
          const s = suivis[c.id];
          return (
            <button key={c.id} className="at-arche" onClick={() => choisir(c.id)}>
              <span className="at-num">{i + 1}</span>
              <img src={c.image} alt="" />
              <em>{c.verbe}</em>
              <strong>{nb(c.titre)}</strong>
              <span className="at-arche-txt">{nb(c.resume)}</span>
              {s?.essais ? (
                <span className={s.meilleur >= SEUIL ? 'at-etat at-etat-ok' : 'at-etat'}>{s.meilleur >= SEUIL ? 'Validée' : 'À reprendre'}, {s.meilleur}/100</span>
              ) : (
                <span className="at-etat">Ouvrir le dossier</span>
              )}
            </button>
          );
        })}
      </div>
      <Bandeau mot="ASTUCE">Tout ce qui se trouve dans un dossier ne mérite pas d'aller dans votre demande.</Bandeau>
    </>
  );
}

function Etabli({ cas, suivi, modifier, retour, voirExemples, corrige }: {
  cas: Cas; suivi: Suivi; modifier: (id: string, f: (s: Suivi) => Suivi) => void;
  retour: () => void; voirExemples: () => void; corrige: (c: Correction) => void;
}) {
  const [indices, setIndices] = useState<Partial<Record<Champ, boolean>>>({});
  const [attente, setAttente] = useState(false);
  const d = suivi.demande;
  const ecrire = useCallback((champ: Champ, f: (v: string) => string) => {
    modifier(cas.id, (s) => ({ ...s, demande: { ...s.demande, [champ]: f(s.demande[champ]).slice(0, 1500) } }));
  }, [cas.id, modifier]);
  const dictee = useDictee(useCallback((champ: Champ, t: string) => ecrire(champ, (v) => (v.trim() ? `${v.trim()} ${t}` : t)), [ecrire]));
  const remplis = CHAMPS.filter((c) => d[c.id].trim()).length;

  const envoyer = async () => {
    setAttente(true);
    let c: Correction;
    try {
      const r = await fetch('/api/atelier/evaluate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cas: cas.id, demande: d }), signal: AbortSignal.timeout(18000),
      });
      if (!r.ok) throw new Error(String(r.status));
      c = await r.json();
    } catch {
      c = corriger(cas, d); // sans réseau, la grille intégrée corrige dans le navigateur
    }
    modifier(cas.id, (s) => ({ ...s, essais: s.essais + 1, meilleur: Math.max(s.meilleur, c.total) }));
    corrige(c);
  };

  return (
    <>
      <div className="at-ligne">
        <Titre sous={cas.mission}>{cas.titre}</Titre>
        <button className="at-lien" onClick={retour}>Changer de situation</button>
      </div>
      <div className="at-etabli">
        <section className="at-dossier" aria-label="Le dossier">
          <h2>Le dossier</h2>
          <Dossier cas={cas} />
        </section>
        <section className="at-demande" aria-label="Votre demande">
          <div className="at-ligne at-demande-tete">
            <h2>Votre demande</h2>
            <button className="at-lien" onClick={voirExemples}>Exemples de prompt</button>
          </div>
          {CHAMPS.map((c, i) => {
            const ecoute = dictee.ecoute === c.id;
            const transcrit = dictee.transcrit === c.id;
            const occupe = !ecoute && Boolean(dictee.ecoute || dictee.transcrit);
            return (
              <div key={c.id} className="at-champ">
                <img src={lettre(i)} alt="" />
                <div>
                  <div className="at-champ-tete">
                    <label htmlFor={`f-${c.id}`}><b>{c.nom}</b> {nb(c.question)}</label>
                    <button className="at-indice" aria-expanded={Boolean(indices[c.id])} onClick={() => setIndices((x) => ({ ...x, [c.id]: !x[c.id] }))}>Coup de pouce</button>
                  </div>
                  {indices[c.id] && <p className="at-indice-txt">{nb(cas.indices[c.id])}</p>}
                  <div className={ecoute ? 'at-saisie at-saisie-on' : 'at-saisie'}>
                    <textarea
                      id={`f-${c.id}`} rows={c.id === 'contexte' ? 5 : 2} maxLength={1500} value={d[c.id]}
                      placeholder={transcrit ? 'Je transcris...' : ecoute ? 'Je vous écoute...' : c.exemple}
                      onChange={(e) => { const v = e.target.value; ecrire(c.id, () => v); }}
                    />
                    <button className="at-micro" disabled={occupe || transcrit} aria-pressed={ecoute} onClick={() => dictee.basculer(c.id)}
                      aria-label={ecoute ? `Arrêter la dictée, ${c.nom}` : `Dicter, ${c.nom}`} title={ecoute ? 'Arrêter' : 'Dicter'}>
                      {ecoute ? <Carre /> : <Micro />}
                    </button>
                  </div>
                  <p className="at-note-dictee" role="status">
                    {ecoute && 'Parlez, puis appuyez sur le carré orange.'}
                    {transcrit && 'Transcription en cours...'}
                    {dictee.erreur?.champ === c.id && nb(dictee.erreur.texte)}
                  </p>
                </div>
              </div>
            );
          })}
          <div className="at-envoi">
            <span>{remplis} case{remplis > 1 ? 's' : ''} sur 5</span>
            <button className="at-pastille" disabled={attente || remplis === 0 || Boolean(dictee.ecoute || dictee.transcrit)} onClick={envoyer}>
              {attente ? 'Correction en cours...' : 'Corriger ma demande'}
            </button>
          </div>
        </section>
      </div>
    </>
  );
}

function Resultat({ cas, suivi, c, reprendre, autre }: { cas: Cas; suivi: Suivi; c: Correction; reprendre: () => void; autre: () => void }) {
  const [monte, setMonte] = useState(false);
  const [modele, setModele] = useState(false);
  const [copie, setCopie] = useState('');
  useEffect(() => { const t = setTimeout(() => setMonte(true), 60); return () => clearTimeout(t); }, []);
  const piece = (id?: string) => cas.pieces.find((p) => p.id === id)?.titre;
  const debloque = c.valide || suivi.essais >= 2;
  const copier = async () => {
    try { await navigator.clipboard.writeText(assembler(suivi.demande)); setCopie('Copiée. Collez-la dans votre IA.'); }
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
      {c.avis && <Bandeau mot="L'AVIS DE L'IA">{c.avis}</Bandeau>}

      <ul className="at-retours">
        {CHAMPS.map((ch, i) => {
          const n = c.champs[ch.id];
          return (
            <li key={ch.id}>
              <img src={lettre(i)} alt="" />
              <div>
                <h2>{ch.nom} <small>{n.note}/20</small></h2>
                {n.note === 0 && <p>{nb('La case est vide. ')}{nb(cas.indices[ch.id])}</p>}
                {n.bravo.length > 0 && <p className="at-bien">{nb(n.bravo.join(' '))}</p>}
                {n.conseil && <p className="at-conseil">{nb(n.conseil)}</p>}
                {n.note > 0 && n.manque.length > 0 && !n.conseil?.startsWith('Vous avez recopié') && (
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
      {modele && <section className="at-modele"><h2>Une demande possible</h2><p>{nb("Ce n'est pas la seule bonne réponse. Comparez surtout ce qu'elle garde, et ce qu'elle laisse de côté.")}</p><Rtcfc d={cas.solution} /></section>}
      {!c.avis && <p className="at-methode">{nb("Correction automatique : elle cherche dans votre texte les informations attendues. Une formulation très inhabituelle peut lui échapper.")}</p>}
    </>
  );
}

function Rtcfc({ d }: { d: Demande }) {
  return <dl className="at-rtcfc">{CHAMPS.map((c, i) => <div key={c.id}><dt><img src={lettre(i)} alt="" />{c.nom}</dt><dd>{nb(d[c.id])}</dd></div>)}</dl>;
}

function Exemples({ fermer }: { fermer: () => void }) {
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
        <div className="at-fort"><b>Demandez plutôt</b><Rtcfc d={e.fort} /></div>
        <Bandeau mot="POURQUOI">{e.pourquoi}</Bandeau>
      </div>
    </dialog>
  );
}

const Micro = () => <svg viewBox="0 0 24 24" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7" /></svg>;
const Carre = () => <svg viewBox="0 0 24 24" aria-hidden><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" /></svg>;
