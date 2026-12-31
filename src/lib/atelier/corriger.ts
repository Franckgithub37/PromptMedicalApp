import { CHAMPS, type Cas, type Champ, type Demande, type Repere } from './cas';

export type NoteChamp = { note: 0 | 7 | 14 | 20; bravo: string[]; manque: { texte: string; source?: string }[]; conseil?: string; plafond?: boolean; /** Phrase de l'IA sur ce que l'apprenant a écrit. */ retour?: string };
export type Correction = {
  total: number;
  valide: boolean;
  champs: Record<Champ, NoteChamp>;
  /** Somme des cinq lettres, avant le retrait des alertes. */
  somme: number;
  alertes: { titre: string; texte: string; sante?: boolean }[];
  /** Mot de l'IA, absent quand seule la grille intégrée a corrigé. */
  avis?: string;
};

export const SEUIL = 75;
/** Points retirés pour chaque alerte. */
export const MALUS = 5;

export function normaliser(t: string): string {
  return t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/(\d)\s*heures?\b/g, '$1 h')
    .replace(/[^a-z0-9:-]+/g, ' ')
    .replace(/(^|\s)-+|-+(\s|$)/g, ' - ')
    .replace(/([a-z])-([a-z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Les mots qui portent la phrase : une date, un horaire ou un numéro se reprennent forcément tels quels. */
const mots = (t: string) => normaliser(t).split(' ').filter((m) => /^[a-z]{2,}$/.test(m));

function textesDuDossier(cas: Cas): string[] {
  return cas.pieces.flatMap((p) => (p.type === 'messages' ? p.bulles.map((b) => b.texte) : p.type === 'labo' ? [] : p.texte));
}

/** Vrai si la réponse reprend au moins `n` mots d'affilée d'une pièce du dossier. */
export function estRecopie(reponse: string, cas: Cas, n = 8): boolean {
  const r = mots(reponse);
  if (r.length < n) return false;
  const pieces = textesDuDossier(cas).map((t) => ` ${mots(t).join(' ')} `);
  for (let i = 0; i + n <= r.length; i++) {
    const suite = ` ${r.slice(i, i + n).join(' ')} `;
    if (pieces.some((p) => p.includes(suite))) return true;
  }
  return false;
}

/** Correction par repères : même barème que l'exercice d'origine (0, 7, 14 ou 20 par lettre, validation à 75). */
export function corriger(cas: Cas, demande: Demande): Correction {
  const norme = Object.fromEntries(CHAMPS.map((c) => [c.id, normaliser(demande[c.id] || '')])) as Demande;
  const champs = {} as Record<Champ, NoteChamp>;

  for (const { id } of CHAMPS) {
    const g = cas.grille[id];
    const texte = norme[id];
    const present = (r: Repere) => r.motif.test(texte);
    const trouves = g.reperes.filter(present);
    const absents = g.reperes.filter((r) => !present(r));
    let note: NoteChamp['note'] = texte.length < 3 ? 0 : trouves.length >= g.plein ? 20 : trouves.length >= g.moyen ? 14 : 7;
    let conseil: string | undefined;
    let plafond: boolean | undefined;

    if (note === 20 && estRecopie(demande[id], cas)) {
      note = 14;
      plafond = true;
      conseil = "Vous avez recopié une phrase du dossier. Reformulez : l'IA suit mieux une consigne écrite pour elle.";
    } else if (note > 0 && note < 20) {
      const ailleurs = CHAMPS.find((c) => c.id !== id && absents.some((r) => estSpecifique(r) && r.motif.test(norme[c.id])));
      if (ailleurs) conseil = `Une partie de la réponse est déjà écrite, mais dans la case ${ailleurs.nom}. Déplacez-la ici.`;
    }
    champs[id] = {
      note,
      bravo: trouves.map((r) => r.ok),
      manque: note === 20 ? [] : absents.map((r) => ({ texte: r.manque, source: r.source })),
      conseil,
      plafond,
    };
  }

  const tout = CHAMPS.map((c) => norme[c.id]).join(' . ');
  const alertes = cas.alertes
    .filter((a) => a.motif.test(tout) && !(a.sauf && a.sauf.test(tout)))
    .map(({ titre, texte, sante }) => ({ titre, texte, sante }));

  return totaliser({ total: 0, somme: 0, valide: false, champs, alertes });
}

/** Seules les informations tirées du dossier peuvent être « mal rangées » : un verbe ou un métier, non. */
const estSpecifique = (r: Repere) => Boolean(r.source);

/** Le total est la somme exacte des cinq lettres, moins MALUS par alerte. Rien d'autre ne joue sur la validation. */
export function totaliser(c: Correction): Correction {
  const somme = CHAMPS.reduce((s, { id }) => s + c.champs[id].note, 0);
  const total = Math.max(0, somme - MALUS * c.alertes.length);
  return { ...c, somme, total, valide: total >= SEUIL };
}

/** La demande assemblée, avec les dièses vus dans la séquence précédente. */
export function assembler(d: Demande): string {
  return CHAMPS.map((c) => `# ${c.nom}\n${d[c.id].trim()}`).join('\n\n');
}
