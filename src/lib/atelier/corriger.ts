import { CHAMPS, type Cas, type Champ, type Demande, type Repere } from './cas';

export type NoteChamp = { note: 0 | 7 | 14 | 20; bravo: string[]; manque: { texte: string; source?: string }[]; conseil?: string };
export type Correction = {
  total: number;
  valide: boolean;
  champs: Record<Champ, NoteChamp>;
  alertes: { titre: string; texte: string }[];
  /** Mot de l'IA, absent quand seule la grille intégrée a corrigé. */
  avis?: string;
};

export const SEUIL = 75;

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
  return cas.pieces.flatMap((p) => (p.type === 'messages' ? p.bulles.map((b) => b.texte) : p.texte));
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
    const trouves = g.reperes.filter((r) => r.motif.test(texte));
    const absents = g.reperes.filter((r) => !r.motif.test(texte));
    let note: NoteChamp['note'] = texte.length < 3 ? 0 : trouves.length >= g.plein ? 20 : trouves.length >= g.moyen ? 14 : 7;
    let conseil: string | undefined;

    if (note === 20 && estRecopie(demande[id], cas)) {
      note = 14;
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
    };
  }

  const tout = CHAMPS.map((c) => norme[c.id]).join(' . ');
  const alertes = cas.alertes
    .filter((a) => a.motif.test(tout) && !(a.sauf && a.sauf.test(tout)))
    .map(({ titre, texte }) => ({ titre, texte }));

  return totaliser({ total: 0, valide: false, champs, alertes });
}

/** Seules les informations tirées du dossier peuvent être « mal rangées » : un verbe ou un métier, non. */
const estSpecifique = (r: Repere) => Boolean(r.source);

/** Additionne les notes. Une case vide, une information périmée ou identifiante bloque la validation. */
export function totaliser(c: Correction): Correction {
  const notes = CHAMPS.map(({ id }) => c.champs[id].note);
  let total = notes.reduce<number>((s, n) => s + n, 0);
  if (c.alertes.length || notes.includes(0)) total = Math.min(total, SEUIL - 1);
  return { ...c, total, valide: total >= SEUIL };
}

/** La demande assemblée, avec les dièses vus dans la séquence précédente. */
export function assembler(d: Demande): string {
  return CHAMPS.map((c) => `# ${c.nom}\n${d[c.id].trim()}`).join('\n\n');
}
