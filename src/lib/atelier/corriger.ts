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
  /** Mode intermédiaire : conseil sur les dièses, sans effet sur la note. */
  dieses?: string;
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

/** Correction par repères : même barème que l'exercice d'origine (0, 7, 14 ou 20 par lettre, validation à 75).
    `entier` (mode intermédiaire) : le texte complet, où une information du dossier compte même mal rangée. */
export function corriger(cas: Cas, demande: Demande, entier?: string): Correction {
  const complet = entier === undefined ? '' : normaliser(entier);
  const norme = Object.fromEntries(CHAMPS.map((c) => [c.id, normaliser(demande[c.id] || '')])) as Demande;
  const champs = {} as Record<Champ, NoteChamp>;

  for (const { id } of CHAMPS) {
    const g = cas.grille[id];
    const texte = norme[id];
    const present = (r: Repere) => r.motif.test(texte) || (estSpecifique(r) && r.motif.test(complet));
    const trouves = g.reperes.filter(present);
    const absents = g.reperes.filter((r) => !present(r));
    let note: NoteChamp['note'] = texte.length < 3 ? 0 : trouves.length >= g.plein ? 20 : trouves.length >= g.moyen ? 14 : 7;
    let conseil: string | undefined;
    let plafond: boolean | undefined;

    if (note === 20 && estRecopie(demande[id], cas)) {
      note = 14;
      plafond = true;
      conseil = "Vous avez recopié une phrase du dossier. Reformulez : l'IA suit mieux une consigne écrite pour elle.";
    } else if (entier === undefined && note > 0 && note < 20) {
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

  const tout = entier === undefined ? CHAMPS.map((c) => norme[c.id]).join(' . ') : complet;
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

/* Mode intermédiaire : une seule zone de texte, que l'apprenant découpe lui-même avec des dièses. */

const TITRES: [Champ, RegExp, RegExp][] = [
  ['role', /^(r[oô]le|persona|profil)\b/i, /^(tu es|agis)\b/i],
  ['tache', /^(t[aâ]ches?|objectif|mission|demande)(?![\wà-ÿ])/i, /^(r[eé]dige|[eé]cris|r[eé]sume|pr[eé]pare|r[eé]ponds|explique)(?![\wà-ÿ])/i],
  ['contexte', /^(contexte|situation|informations?)\b/i, /^$a/],
  ['format', /^(format|forme|pr[eé]sentation|support)\b/i, /^$a/],
  ['contraintes', /^(contraintes?|limites?|r[eè]gles?|consignes?|ton)\b/i, /^$a/],
];

/** Range le texte sous chaque dièse. `reste` : ce qui n'est sous aucune rubrique reconnue. */
export function decouper(texte: string): { demande: Demande; sections: Champ[]; reste: string } {
  const demande: Demande = { role: '', tache: '', contexte: '', format: '', contraintes: '' };
  const sections: Champ[] = [];
  let reste = '';
  let courant: Champ | null = null;
  for (const ligne of texte.split(/\r?\n/)) {
    const titre = ligne.match(/^\s*#+\s*(.*)$/)?.[1].replace(/\*/g, '').trim();
    let contenu = ligne;
    if (titre !== undefined) {
      const t = TITRES.find(([, nom, debut]) => nom.test(titre) || debut.test(titre));
      // Un sous-chapitre (« ## Longueur ») reste dans la rubrique ouverte.
      if (t || !/^\s*##/.test(ligne)) courant = t?.[0] ?? null;
      if (t && !sections.includes(t[0])) sections.push(t[0]);
      contenu = t && t[1].test(titre) ? titre.replace(t[1], '').replace(/^\s*[:.-]\s*/, '') : titre;
    }
    if (courant) demande[courant] += `${contenu}\n`;
    else reste += `${contenu}\n`;
  }
  for (const c of CHAMPS) demande[c.id] = demande[c.id].trim();
  return { demande, sections, reste: reste.trim() };
}

const enListe = (noms: string[]) => (noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}` : noms[0]);

const ROLE = /\b(tu (es|seras|sais)|vous etes|agis\w*|en tant que|comporte\w*|joue\w*|mets toi|incarne\w*|dans la peau|(ton|le) role)\b/;
/** Une limite s'annonce en tête de proposition : « Ton cordial », « sans promesse », « N'invente rien ». */
const LIMITE = /^(et |mais |surtout |tu |il |avec )*((un |le )?ton|(un )?style|sans|pas|aucune?|evite\w*|ne|n|ni|jamais|uniquement|seulement|reste\w*|sois|garde\w*|respecte\w*|signale\w*|commence\w*|explique\w*|utilise\w*|emploie\w*|adopte\w*|rassur\w*|renvoie\w*|(des )?(mots|termes)|(un )?(langage|vocabulaire))\b/;

/** Dans un texte où cette lettre n'a pas de dièse, ce qui lui revient vraiment. Vide si la lettre est absente :
    « cadre de santé » dans le contexte n'est pas un rôle, « un courriel » dans la tâche n'est pas un format. */
function extraire(cas: Cas, id: Champ, texte: string): string {
  const { reperes } = cas.grille[id];
  const [verbe, produit] = cas.grille.tache.reperes;
  const couper = (t: string, signes: RegExp) => t.split(signes).map(normaliser).filter(Boolean);
  const propositions = couper(texte, /[.!?;,:\n]+/);
  const trouve = (t: string) => reperes.some((r) => r.motif.test(t));
  const estLimite = (p: string) => LIMITE.test(p) && cas.grille.contraintes.reperes.some((r) => r.motif.test(p.replace('sans decision', '')));
  /** La consigne : du verbe, en tête ou après « peux-tu », « je veux que tu », jusqu'à la fin de la proposition. */
  const consigne = new RegExp(`(?:^(?:(?:et|donc|alors|puis|maintenant|bonjour) )*|\\b(?:tu (?:vas|dois|peux)|peux tu|que tu|merci de|veux|voudrais|faut) (?:\\w+ ){0,2}?)(${verbe.motif.source}.*)$`);
  const taches = propositions.map((p) => p.match(consigne)?.[1] ?? '').filter((p) => cas.grille.tache.reperes.filter((r) => r.motif.test(p)).length >= 2);

  switch (id) {
    case 'role': {
      const metier = new RegExp(`^(une? )?${reperes[0].motif.source}`);
      return couper(texte, /[.!?;\n]+/).filter((p) => ROLE.test(p) || metier.test(p)).join(' . ');
    }
    case 'tache':
      return taches.join(' . ');
    case 'contexte':
      return propositions.some((p) => !estLimite(p) && !ROLE.test(p) && !taches.some((t) => p.endsWith(t)) && trouve(p)) || taches.some(trouve) ? texte : '';
    case 'format': {
      // Le document demandé (« une fiche ») ne suffit pas : il faut une forme ou une longueur. Un tableau en est une.
      const autres = new RegExp(`(?!\\btableau)${produit.motif.source}|\\bmots (simples|clairs|courants|de tous)`, 'g');
      return propositions.some((p) => !ROLE.test(p) && trouve(p.replace(autres, ' '))) ? texte : '';
    }
    case 'contraintes':
      return propositions.filter(estLimite).join(' . ');
  }
}

/** Note le contenu, où qu'il soit. Les dièses ne font ni monter ni baisser la note : ils donnent lieu à un conseil. */
export function corrigerLibre(cas: Cas, texte: string): Correction {
  const { demande, sections } = decouper(texte);
  const remplies = CHAMPS.filter(({ id }) => sections.includes(id) && demande[id]);
  const lue = { ...demande };
  for (const c of CHAMPS) if (!remplies.includes(c)) lue[c.id] = extraire(cas, c.id, texte);
  const c = corriger(cas, lue, texte);
  const rangee = corriger(cas, demande);

  const malRangees: string[] = [];
  for (const champ of CHAMPS) {
    const n = c.champs[champ.id];
    if (remplies.includes(champ)) {
      if (n.note > rangee.champs[champ.id].note) malRangees.push(champ.nom);
      continue;
    }
    // Lue hors de sa rubrique : rien trouvé vaut case vide, et une recopie ne pénalise que le contexte.
    if (n.bravo.length === 0) c.champs[champ.id] = { ...n, note: 0 };
    else if (n.plafond && champ.id !== 'contexte') c.champs[champ.id] = { note: 20, bravo: n.bravo, manque: [] };
  }

  const absentes = CHAMPS.filter((x) => !sections.includes(x.id)).map((x) => `« # ${x.nom} »`);
  const conseils: string[] = [];
  if (absentes.length === 5) {
    conseils.push("Vous n'avez placé aucun dièse. L'IA peut vous comprendre quand même, mais elle reçoit un seul bloc : à elle de deviner où finit le contexte et où commencent les consignes. Une ligne « # Rôle », une ligne « # Contexte », et chaque partie devient claire. Pour vous aussi, au moment de corriger.");
  } else if (absentes.length) {
    conseils.push(
      absentes.length > 1
        ? `Il manque ${enListe(absentes)}. Sans ces repères, ces parties se fondent dans le reste, et l'IA peut passer à côté. Ouvrez chacune sur une nouvelle ligne.`
        : `Il manque ${absentes[0]}. Sans ce repère, cette partie se fond dans le reste, et l'IA peut passer à côté. Ouvrez-la sur une nouvelle ligne.`
    );
  }
  if (malRangees.length) {
    conseils.push(`Une partie de ce qui concerne ${enListe(malRangees.map((x) => `« ${x} »`))} se trouve sous un autre dièse. Regroupez-la au bon endroit : une seule idée par rubrique.`);
  }
  if (!conseils.length) conseils.push("Vos cinq dièses sont en place. L'IA voit où commence chaque partie, et vous pourrez en modifier une sans toucher aux autres.");
  return { ...totaliser(c), dieses: conseils.join(' ') };
}
