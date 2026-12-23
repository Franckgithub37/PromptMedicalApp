import type { Cas, Piece } from '@/lib/atelier/cas';
import { nb } from './texte';

const ICONES: Record<Piece['type'], string> = { courriel: 'ic-mail', messages: 'ic-tel', vocal: 'ic-micro', carnet: 'ic-stylo', postit: 'ic-ampoule', labo: 'ic-loupe' };

function Corps({ p }: { p: Piece }) {
  switch (p.type) {
    case 'courriel':
      return (
        <>
          <p className="at-mail-tete"><b>{nb(p.de)}</b><span>{nb(p.objet)}</span></p>
          {p.texte.map((t) => <p key={t}>{nb(t)}</p>)}
        </>
      );
    case 'messages':
      return (
        <>
          <p className="at-tel-tete">{nb(p.de)}</p>
          {p.bulles.map((b) => <p key={b.texte} className={b.moi ? 'at-bulle at-bulle-moi' : 'at-bulle'}><span className="at-lu">{b.moi ? 'Vous : ' : `${p.de} : `}</span>{nb(b.texte)}</p>)}
        </>
      );
    case 'vocal':
      return (
        <>
          <p className="at-vocal-tete"><b>{nb(p.de)}</b>
            <span className="at-onde" aria-hidden>{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ height: `${20 + Math.abs(Math.sin(i * 1.7) * 60 + Math.cos(i * 0.6) * 20)}%` }} />)}</span>
            <span>{p.duree}</span></p>
          {p.texte.map((t) => <p key={t}>{nb(t)}</p>)}
        </>
      );
    case 'carnet':
      return <ul>{p.texte.map((t) => <li key={t}>{nb(t)}</li>)}</ul>;
    case 'labo':
      return (
        <>
          <p className="at-labo-tete">{nb(p.patient)}</p>
          <table>
            <thead><tr><th scope="col">Analyse</th><th scope="col">Résultat</th><th scope="col">Repères</th></tr></thead>
            <tbody>{p.lignes.map((l) => <tr key={l.nom} className={l.haut ? 'at-haut' : undefined}><th scope="row">{l.nom}</th><td>{nb(l.valeur)}{l.haut && <span className="at-lu"> (élevé)</span>}</td><td>{l.repere}</td></tr>)}</tbody>
          </table>
        </>
      );
    case 'postit':
      return <>{p.texte.map((t) => <p key={t}>{nb(t)}</p>)}</>;
  }
}

export function Dossier({ cas }: { cas: Cas }) {
  return (
    <div className="at-pieces">
      {[[0, 2], [1, 3]].map((colonne) => (
        <div key={colonne[0]}>{colonne.map((n) => cas.pieces[n]).map((p) => (
        <article key={p.id} id={p.id} className={`at-piece at-${p.type}`} aria-label={p.titre}>
          <img className="at-piece-ic" src={`/atelier/img/${ICONES[p.type]}.webp`} alt="" />
          <h3>{p.titre}{p.type === 'vocal' && <small> transcrit</small>}</h3>
          <div className="at-corps"><Corps p={p} /></div>
        </article>
        ))}</div>
      ))}
    </div>
  );
}
