/* Contenu de l'atelier RTCFC : trois situations non cliniques, chacune avec un dossier de quatre pièces.
   Les informations sont volontairement mélangées : aucune pièce ne correspond à une seule lettre,
   chaque dossier contient du bruit et une information périmée. */

export type Champ = 'role' | 'tache' | 'contexte' | 'format' | 'contraintes';
export type Demande = Record<Champ, string>;

export const CHAMPS: { id: Champ; nom: string; question: string; exemple: string }[] = [
  { id: 'role', nom: 'Rôle', question: "Qui est l'IA ?", exemple: 'Tu es...' },
  { id: 'tache', nom: 'Tâche', question: 'Que doit-elle faire ?', exemple: 'Un verbe, un résultat attendu...' },
  { id: 'contexte', nom: 'Contexte', question: 'Dans quelle situation ?', exemple: 'Ce que vous diriez à un remplaçant...' },
  { id: 'format', nom: 'Format', question: 'Sous quelle forme ?', exemple: 'Le support, la longueur...' },
  { id: 'contraintes', nom: 'Contraintes', question: 'Quelles limites ?', exemple: "Le ton, ce qu'il faut éviter..." },
];

export type Piece =
  | { id: string; type: 'courriel'; titre: string; de: string; objet: string; texte: string[] }
  | { id: string; type: 'messages'; titre: string; de: string; bulles: { moi?: boolean; texte: string }[] }
  | { id: string; type: 'postit'; titre: string; texte: string[] }
  | { id: string; type: 'vocal'; titre: string; de: string; duree: string; texte: string[] }
  | { id: string; type: 'carnet'; titre: string; texte: string[] };

/** Un repère : ce que la correction cherche dans une case. `motif` s'applique au texte normalisé
    (minuscules, sans accents, espaces simples). `source` : pièce(s) où se trouvait l'information. */
export type Repere = { ok: string; manque: string; motif: RegExp; source?: string };

export type Grille = { reperes: Repere[]; plein: number; moyen: number };

export type Alerte = { motif: RegExp; sauf?: RegExp; titre: string; texte: string };

export type Cas = {
  id: string;
  image: string;
  verbe: string;
  titre: string;
  resume: string;
  mission: string;
  pieces: Piece[];
  indices: Record<Champ, string>;
  grille: Record<Champ, Grille>;
  /** Informations périmées ou identifiantes : tant qu'elles sont dans la demande, pas de validation. */
  alertes: Alerte[];
  solution: Demande;
};

const LIEU = /\b(etablissement|hopital|clinique|ehpad|sante|cabinet|service|centre|medico|soins?|medical[es]*)\b/;

export const CAS: Cas[] = [
  {
    id: 'parking',
    image: '/atelier/img/parking.webp',
    verbe: 'Prévenir',
    titre: 'Le parking ferme',
    resume: 'Informer toute une équipe, sans la noyer.',
    mission: "Des travaux vont changer les habitudes de vos collègues. C'est à vous de les prévenir, et l'IA va vous aider à écrire le message.",
    pieces: [
      {
        id: 'p1', type: 'courriel', titre: 'Le courriel', de: 'Services techniques', objet: 'Réfection voirie, lot 4',
        texte: [
          "Bonjour, la réfection de l'enrobé du parking du personnel débutera le 8 mars, pour trois semaines. L'accès sera condamné jour et nuit.",
          "Les véhicules pourront stationner rue des Tilleuls, à dix minutes à pied, avec le badge habituel. Le parking des visiteurs reste réservé aux visiteurs.",
          'Référence chantier 2217, bon de commande joint.',
        ],
      },
      {
        id: 'p2', type: 'messages', titre: 'Les messages', de: 'Samia',
        bulles: [
          { texte: "J'ai eu les services techniques. L'entreprise a du retard, ils attaquent le 15 finalement. La durée ne bouge pas." },
          { moi: true, texte: 'Et celles qui commencent à 6 h 30 ? Dix minutes dans le noir...' },
          { texte: "Navette jusqu'à l'entrée, de 6 h à 7 h 30 et de 20 h 30 à 22 h. Tu t'en charges ? Même les remplaçants et l'équipe de nuit doivent être au courant." },
        ],
      },
      {
        id: 'p3', type: 'postit', titre: 'Le pense-bête',
        texte: ["L'an dernier : deux pages sur les travaux. Personne ne les a lues !", 'Devant la machine à café, on a le temps de remuer son sucre. Pas plus.'],
      },
      {
        id: 'p4', type: 'vocal', titre: 'Le message vocal', de: 'Karim', duree: '0:24',
        texte: [
          "Pour les questions, ils appellent l'accueil, poste 41 20. Et pitié, pas mon portable comme la dernière fois, le 06 39 98 12 34 : j'ai eu des appels à minuit.",
          "Ah, et la dernière note, les gens l'ont prise comme un reproche. Alors qu'ils n'y sont pour rien.",
        ],
      },
    ],
    indices: {
      role: "Dans un établissement, qui sait écrire un message que tout le monde lit ?",
      tache: "Samia vous demande de vous en charger. De vous charger de quoi, exactement ?",
      contexte: "Quoi, à partir de quand, pour combien de temps, pour qui, et quelle solution de repli ? Attention, une date a changé.",
      format: "Relisez le pense-bête : où ce message sera-t-il lu, et en combien de temps ?",
      contraintes: "Karim vous donne deux leçons tirées de la dernière fois.",
    },
    grille: {
      role: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(communica\w*|cadre|assistant\w*|secretaire|responsable|charge\w*|redact\w*|logisti\w*|coordinat\w*|gestionnaire|expert\w*)\b/, ok: 'Le métier est clair.', manque: 'Donnez un métier à l\'IA, par exemple chargé de communication.' },
          { motif: new RegExp(LIEU.source + '|\\b(interne|equipes?)\\b'), ok: 'Le lieu ou le public est précisé.', manque: 'Précisez où : communication interne, établissement de santé...' },
        ],
      },
      tache: {
        plein: 3, moyen: 2,
        reperes: [
          { motif: /\b(redige\w*|ecri[st]\w*|prepare\w*|cree\w*|concoi\w*|propose\w*|formule\w*|produi\w*|realise\w*|fais)\b/, ok: "Le verbe d'action est là.", manque: 'Commencez par un verbe : rédige, écris, prépare.' },
          { motif: /\b(affiche\w*|note|message|information|annonce|memo|courriel|mail|texte|communication|mot)\b/, ok: 'On sait ce que l\'IA doit produire.', manque: 'Nommez le résultat attendu : une affiche, une note, un message.' },
          { motif: /\b(parking|stationne\w*|travaux|fermeture|ferme)\b/, ok: 'Le sujet est nommé.', manque: 'Dites de quoi parle le message : la fermeture du parking.' },
        ],
      },
      contexte: {
        plein: 4, moyen: 2,
        reperes: [
          { motif: /\b15 (mars|mar)\b|\b(le|du|au|des le) 15\b|\bquinze mars\b/, ok: 'La bonne date : le 15 mars.', manque: 'La date de début, dans sa dernière version.', source: 'p2' },
          { motif: /\b(3|trois) semaines?\b|\b21 jours\b/, ok: 'La durée des travaux.', manque: 'La durée : trois semaines.', source: 'p1' },
          { motif: /\btilleuls?\b/, ok: 'Le stationnement de repli.', manque: 'Le stationnement de repli, rue des Tilleuls.', source: 'p1' },
          { motif: /\bnavettes?\b/, ok: 'La navette.', manque: 'La navette, et ses horaires.', source: 'p2' },
          { motif: /\b(nuit|remplacant\w*|tout le personnel|toute l equipe|toutes les equipes|ensemble du personnel|tous les (agents|collegues|salaries|professionnels))\b/, ok: 'Le public visé, équipe de nuit et remplaçants compris.', manque: 'À qui ça s\'adresse : tout le monde, nuit et remplaçants compris.', source: 'p2' },
        ],
      },
      format: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(affiche\w*|a4|a3|une page|1 page|panneau|recto)\b/, ok: 'Le support est adapté au lieu.', manque: 'Le support : une affiche d\'une page.', source: 'p3' },
          { motif: /\b(court\w*|bref|breve|lignes?|mots|puces?|points?|titre|gros caracteres|secondes?|coup d oeil|concis\w*|synthetique|phrases?)\b/, ok: 'La longueur est cadrée.', manque: 'La longueur : quelques lignes, lisibles le temps d\'un café.', source: 'p3' },
        ],
      },
      contraintes: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(cordial\w*|bienveillan\w*|rassurant\w*|chaleureu\w*|positi\w*|sympathique|aimable|neutre|courtois\w*|poli\w*|empathi\w*|(sans|aucun|pas de|ni) (\w+ ){0,3}(reproche\w*|culpabilis\w*|moralis\w*|accus\w*))\b|\bne (\w+ ){0,3}(culpabilis\w*|reproch\w*|accus\w*)/, ok: 'Le ton est donné.', manque: 'Le ton : la dernière note a été vécue comme un reproche.', source: 'p4' },
          { motif: /\b41 ?20\b|\baccueil\b/, ok: 'Le bon contact pour les questions.', manque: 'Le contact à indiquer : l\'accueil, poste 41 20.', source: 'p4' },
          { motif: /\b(numeros?|telephones?|portables?|coordonnees|donnees?) (\w+ ){0,2}(personnel\w*|prive\w*|nominati\w*|identifiant\w*)|\b(aucun|sans|pas de) (\w+ ){0,2}(numeros?|portables?|noms?|donnees)\b/, ok: 'Aucune coordonnée personnelle.', manque: 'Aucun numéro personnel sur le document.', source: 'p4' },
        ],
      },
    },
    alertes: [
      { motif: /\b(le |du |au )?(8|huit|08) mars\b/, sauf: /\b(au lieu|initialement|et non|pas le|plus le|repousse\w*|decale\w*|reporte\w*)\b/, titre: 'Une date périmée', texte: "Vous annoncez le 8 mars, mais Samia a une information plus récente. Avec la mauvaise date, toute l'équipe se trompe d'une semaine." },
      { motif: /06 ?39 ?98/, titre: 'Un numéro personnel', texte: 'Le portable de Karim est dans votre demande. Une coordonnée personnelle ne se confie pas à une IA, même pour lui dire de ne pas la reprendre.' },
    ],
    solution: {
      role: "Tu es chargé de communication interne dans un établissement de santé.",
      tache: "Rédige une affiche qui annonce au personnel la fermeture provisoire de son parking.",
      contexte: "Le parking du personnel ferme pour travaux à partir du 15 mars, pendant trois semaines. En attendant, chacun se gare rue des Tilleuls : le badge ne change pas, l'entrée est à dix minutes de marche. Une navette rejoint l'entrée de 6 h à 7 h 30, puis de 20 h 30 à 22 h. Le message concerne tout le monde, équipe de nuit et remplaçants compris.",
      format: "Une page A4 à afficher en salle de pause : un titre, puis cinq lignes au maximum. On doit tout comprendre en dix secondes.",
      contraintes: "Ton cordial, sans aucun reproche. Pour les questions, renvoie vers l'accueil, poste 41 20. Aucun nom ni numéro personnel. N'ajoute aucune information que je ne t'ai pas donnée.",
    },
  },
  {
    id: 'reunion',
    image: '/atelier/img/reunion.webp',
    verbe: 'Résumer',
    titre: 'La réunion a débordé',
    resume: 'Tirer l\'essentiel d\'une heure de discussion.',
    mission: "La réunion d'équipe est partie dans tous les sens. Vos notes aussi. Il faut en sortir un document que chacun lira jusqu'au bout.",
    pieces: [
      {
        id: 'r1', type: 'carnet', titre: 'Vos notes',
        texte: [
          "Machine à café en panne : on y passe un quart d'heure",
          'Téléphone : ça sonne dans le vide entre 12 h et 14 h. Nadia propose un roulement à deux. Tous partants, on essaie dès le 1er avril',
          'Procédures : trois versions du même classeur ! Paul garde la bonne, jette les autres, avant le 15 avril',
          'Paul et Luc se chauffent sur les plannings',
          'Formation incendie : on en parle... on verra',
        ],
      },
      {
        id: 'r2', type: 'courriel', titre: 'Le courriel', de: 'Hélène', objet: 'Absente mardi',
        texte: [
          "Bonjour, j'étais en congé. Tu peux me dire ce qui change pour moi, et à partir de quand ?",
          "Le dernier compte rendu faisait quatre pages, j'ai abandonné à la deuxième. L'équipe d'à côté met tout dans trois colonnes : on voit d'un coup d'œil qui fait quoi, et pour quand.",
        ],
      },
      {
        id: 'r3', type: 'messages', titre: 'Les messages', de: 'Nadia',
        bulles: [
          { texte: "Pour le téléphone, j'ai vérifié : l'accueil rouvre à 13 h 30. Donc le roulement, c'est 12 h - 13 h 30." },
          { moi: true, texte: 'Merci, je corrige.' },
          { texte: "Et l'incendie, on n'a rien tranché, hein. Luc est persuadé que c'est fait." },
        ],
      },
      {
        id: 'r4', type: 'vocal', titre: 'Le message vocal', de: 'Votre responsable', duree: '0:19',
        texte: [
          "Je transmets ton document à la direction jeudi. Elle ne connaît pas le service : si tu écris trois sigles, elle m'appelle.",
          "Et ce qui s'est dit entre Paul et Luc, ça reste dans la pièce.",
        ],
      },
    ],
    indices: {
      role: "Qui, d'habitude, transforme une discussion en document clair ?",
      tache: "Hélène ne veut pas savoir ce qui s'est dit. Que veut-elle savoir ?",
      contexte: "Qu'est-ce qui a été décidé, pour quand, et qui va lire ? Attention, un horaire a été corrigé.",
      format: "Hélène vous décrit, sans le dire, le document qu'elle aimerait recevoir.",
      contraintes: "Qu'est-ce qui ne doit pas sortir de la pièce, et qu'est-ce que l'IA risque d'inventer ?",
    },
    grille: {
      role: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(secretaire|assistant\w*|redact\w*|cadre|coordinat\w*|responsable|charge\w*|expert\w*|rapporteur\w*|greffier\w*)\b/, ok: 'Le métier est clair.', manque: 'Donnez un métier à l\'IA, par exemple secrétaire de séance.' },
          { motif: new RegExp(LIEU.source + '|\\b(seance|reunions?|synthese\\w*|comptes? rendus?|equipes?|direction)\\b'), ok: 'Sa spécialité est précisée.', manque: 'Précisez sa spécialité : habitué aux comptes rendus, dans un service de soins...' },
        ],
      },
      tache: {
        plein: 3, moyen: 2,
        reperes: [
          { motif: /\b(redige\w*|ecri[st]\w*|resume\w*|synthetise\w*|prepare\w*|transforme\w*|extrai\w*|liste\w*|etabli\w*|fais|reprend\w*|mets)\b/, ok: "Le verbe d'action est là.", manque: 'Commencez par un verbe : rédige, résume, extrais.' },
          { motif: /\b(comptes? rendus?|releve|synthese|resume|recapitulatif|bilan|document|tableau)\b/, ok: 'On sait ce que l\'IA doit produire.', manque: 'Nommez le résultat attendu : un compte rendu, un relevé.' },
          { motif: /\b(decisions?|decide\w*|actions?|qui fait quoi|ce qui change|a faire)\b/, ok: 'Vous visez les décisions, pas la discussion.', manque: 'Dites ce qu\'il faut retenir : les décisions, pas les échanges.', source: 'r2' },
        ],
      },
      contexte: {
        plein: 4, moyen: 2,
        reperes: [
          { motif: /\b(roulement|permanence|telephon\w*|appels?|standard)\b/, ok: 'Le roulement au téléphone.', manque: 'La première décision : le roulement au téléphone.', source: 'r1' },
          { motif: /\b13 ?h ?30\b|\b13:30\b|\btreize heures trente\b/, ok: 'Le bon horaire : 12 h à 13 h 30.', manque: 'L\'horaire du roulement, dans sa dernière version.', source: 'r3' },
          { motif: /\b(1er|premier|1) avril\b/, ok: 'La date de début, le 1er avril.', manque: 'La date de début du roulement.', source: 'r1' },
          { motif: /\b(procedures?|classeurs?)\b/, ok: 'Le tri des procédures.', manque: 'La deuxième décision : le tri des procédures, avant le 15 avril.', source: 'r1' },
          { motif: /\b(incendie)\b/, ok: 'Le sujet resté ouvert.', manque: 'Le sujet resté sans décision : la formation incendie.', source: 'r3' },
          { motif: /\b(absent\w*|direction|conges?|n (y )?etai\w* pas)\b/, ok: 'Les lecteurs sont identifiés.', manque: 'Qui va lire : les absents, puis la direction.', source: 'r4' },
        ],
      },
      format: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(tableaux?|colonnes?)\b/, ok: 'Le tableau que tout le monde attend.', manque: 'La structure : un tableau à trois colonnes, qui, quoi, quand.', source: 'r2' },
          { motif: /\b((une|1) (seule )?page|court\w*|bref|breve|lignes?|mots|concis\w*|coup d oeil|demi page|qui,? quoi|(3|trois) colonnes|maximum|echeances?)\b/, ok: 'La longueur ou le contenu est cadré.', manque: 'La longueur : une page au maximum.', source: 'r2' },
        ],
      },
      contraintes: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(sigles?|jargon|abreviations?|acronymes?|langage (simple|clair|courant)|mots simples|comprehensible\w*)\b/, ok: 'Lisible par la direction.', manque: 'Pas de sigle : la direction ne connaît pas le service.', source: 'r4' },
          { motif: /\b(tensions?|desaccords?|conflits?|disputes?|confidentiel\w*|accrochages?|altercations?|echanges? (vifs?|tendus?)|differends?|discussions? (entre|privee?s?)|entre collegues|plannings?|neutre|factuel\w*)\b/, ok: 'Le désaccord reste dans la pièce.', manque: 'Rien sur le désaccord entre collègues.', source: 'r4' },
          { motif: /\b(invente\w*|n ajoute\w*|suppose\w*|deduis\w*|non (decide\w*|tranche\w*)|pas (ete )?(decide\w*|tranche\w*)|sans decision|a (trancher|decider|confirmer)|en suspens|reste\w* ouvert\w*|uniquement (les|ce)|en attente)\b/, ok: 'L\'IA sait ce qu\'elle ne doit pas inventer.', manque: 'Demandez de signaler ce qui n\'est pas décidé, sans rien inventer.', source: 'r3' },
        ],
      },
    },
    alertes: [
      { motif: /\b12 ?h?(eures)? ?(00)? ?(a|et|-|jusqu a) ?14 ?h/, sauf: /\b13 ?h ?30\b/, titre: 'Un horaire périmé', texte: "Vous avez repris 12 h - 14 h, comme dans vos notes. Nadia a corrigé depuis : la direction recevrait un horaire faux." },
      { motif: /\bpaul\b.{0,40}\bluc\b|\bluc\b.{0,40}\bpaul\b/, titre: 'Un échange confidentiel', texte: "Vous citez Paul et Luc ensemble. Dites plutôt « ne mentionne aucun désaccord entre collègues » : l'IA n'a pas besoin des prénoms, et le document ira à la direction." },
    ],
    solution: {
      role: "Tu es secrétaire de séance dans un service de soins, habitué à rédiger des comptes rendus clairs.",
      tache: "Rédige le compte rendu de notre réunion d'équipe en ne gardant que les décisions prises.",
      contexte: "Deux décisions. Un roulement à deux au téléphone, de 12 h à 13 h 30, à l'essai à partir du 1er avril, coordonné par Nadia. Un tri du classeur des procédures, fait par Paul avant le 15 avril, pour ne garder qu'une version. La formation incendie a été évoquée, sans décision. Le document sera lu par les collègues absents, puis par la direction, qui ne connaît pas le service.",
      format: "Un tableau à trois colonnes : la décision, qui s'en occupe, pour quand. Une page au maximum, avec une ligne à part pour ce qui reste à décider.",
      contraintes: "Aucun sigle, des mots simples. Ne mentionne aucun désaccord entre collègues. N'invente rien : si une information manque, écris « à préciser ».",
    },
  },
  {
    id: 'courriel',
    image: '/atelier/img/courriel.webp',
    verbe: 'Répondre',
    titre: 'Le courriel qui fâche',
    resume: 'Répondre à un mécontent, sans promettre la lune.',
    mission: "Une personne a trop attendu, et elle vous l'écrit. Il faut lui répondre aujourd'hui, avec tact, et sans dire n'importe quoi.",
    pieces: [
      {
        id: 'c1', type: 'courriel', titre: 'Le courriel reçu', de: 'Bernard Delmas', objet: "Plus d'une heure d'attente !",
        texte: [
          "J'avais rendez-vous mardi à 10 h. J'ai été appelé à 11 h 10. Pendant tout ce temps, personne n'est venu nous dire un mot. J'ai posé la question, on m'a répondu : « C'est comme ça. »",
          "J'ai perdu ma matinée de travail. Je ne demande pas un geste, je veux comprendre. Et je veux que vous me garantissiez que cela n'arrivera plus.",
        ],
      },
      {
        id: 'c2', type: 'carnet', titre: "Le cahier de l'accueil",
        texte: [
          'Mardi. Panne informatique de 9 h 40 à 10 h 35, dossiers inaccessibles',
          "Un seul poste d'accueil ouvert sur deux, Julie absente et pas remplacée",
          'Livraison de papier reçue',
          "Écran de la salle d'attente toujours éteint",
        ],
      },
      {
        id: 'c3', type: 'messages', titre: 'Les messages', de: 'Votre responsable',
        bulles: [
          { texte: "Vu le courriel. On lui doit des excuses, surtout pour le silence. Mais on ne garantit rien : une panne, ça peut revenir." },
          { moi: true, texte: "Je parle de l'absence de Julie ?" },
          { texte: "Non, ça ne le regarde pas. Dis-lui plutôt que l'écran marche enfin et affiche le retard en direct. S'il veut me parler, c'est le 41 35 maintenant, le matin." },
        ],
      },
      {
        id: 'c4', type: 'postit', titre: 'Le pense-bête',
        texte: [
          'Réclamations : poste 41 20',
          "Notre réponse type « Nous avons bien pris note de votre remarque » : la dernière personne a réécrit, deux fois plus fâchée.",
          "Les gens nous lisent sur leur téléphone. S'il faut faire défiler, c'est raté.",
        ],
      },
    ],
    indices: {
      role: "Qui, dans un établissement, répond aux personnes mécontentes ?",
      tache: "Il faut répondre, oui. Mais à quoi, et par quel moyen ?",
      contexte: "Que lui est-il arrivé, pourquoi, et qu'est-ce qui a changé depuis ? Sans son nom. Et vérifiez le numéro de poste.",
      format: "Sur quel appareil votre réponse sera-t-elle lue ?",
      contraintes: "Il réclame une garantie, votre responsable la refuse. Et une réponse type a déjà mal tourné.",
    },
    grille: {
      role: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(charge\w*|responsable|secretaire|assistant\w*|mediat\w*|cadre|redact\w*|expert\w*|conseill\w*|agent|communica\w*)\b/, ok: 'Le métier est clair.', manque: 'Donnez un métier à l\'IA, par exemple chargé des relations avec les usagers.' },
          { motif: new RegExp(LIEU.source + '|\\b(usagers?|patients?|relations?|accueil|reclamations?|clientele)\\b'), ok: 'Sa spécialité est précisée.', manque: 'Précisez sa spécialité : relations avec les usagers, accueil d\'un établissement de santé...' },
        ],
      },
      tache: {
        plein: 3, moyen: 2,
        reperes: [
          { motif: /\b(redige\w*|ecri[st]\w*|repond\w*|prepare\w*|formule\w*|propose\w*|fais)\b/, ok: "Le verbe d'action est là.", manque: 'Commencez par un verbe : rédige, réponds.' },
          { motif: /\b(reponse|courriel|mail|e mail|email|message|lettre|courrier)\b/, ok: 'On sait ce que l\'IA doit produire.', manque: 'Nommez le résultat attendu : une réponse, un courriel.' },
          { motif: /\b(mecontent\w*|reclamation|plainte|plaint|attente|attendu|retard|fache\w*|insatisf\w*|patiente)\b/, ok: 'Le motif est nommé.', manque: 'Dites à quoi on répond : une réclamation sur l\'attente.', source: 'c1' },
        ],
      },
      contexte: {
        plein: 4, moyen: 2,
        reperes: [
          { motif: /\b(1 ?h ?10|70 minutes|plus d (une|1) ?h(eure)?|(une|1) heure (dix|10|et)|11 ?h ?10|soixante dix minutes)\b/, ok: "La durée de l'attente.", manque: "Combien de temps la personne a attendu : une heure dix.", source: 'c1' },
          { motif: /\b(sans (\w+ ){0,3}(explication\w*|information\w*|nouvelles?|mot)|aucune? (information|explication|nouvelle|mot)|personne (\w+ ){0,4}(explique\w*|informe\w*|prevenu\w*|dit|dire|mot)|silence|pas (ete )?(informe\w*|prevenu\w*)|c est comme ca)\b/, ok: 'Le vrai reproche : le silence.', manque: "Ce qui l'a vraiment fâché : personne ne l'a informé.", source: 'c1' },
          { motif: /\b(panne|informatique|dossiers? inaccessibles?)\b/, ok: 'La cause du retard.', manque: 'La cause : une panne informatique.', source: 'c2' },
          { motif: /\b(ecran|affich\w* (\w+ ){0,3}(retard|attente)|temps reel|en direct)\b/, ok: 'Ce qui a changé depuis.', manque: "Ce qui a changé : l'écran affiche maintenant le retard.", source: 'c3' },
          { motif: /\b41 ?35\b/, ok: 'Le bon poste, 41 35.', manque: 'Le numéro à donner, dans sa dernière version.', source: 'c3' },
        ],
      },
      format: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(courriel|mail|e mail|email|message|objet)\b/, ok: 'Le support est nommé.', manque: 'Le support : un courriel, avec son objet.', source: 'c1' },
          { motif: /\b(court\w*|bref|breve|lignes?|mots|paragraphes?|phrases?|telephone|smartphone|sans (\w+ )?defiler|concis\w*)\b/, ok: 'La longueur est cadrée.', manque: 'La longueur : lisible sur un téléphone, sans défiler.', source: 'c4' },
        ],
      },
      contraintes: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(excus\w*|desole\w*|empathi\w*|sincer\w*|humain\w*|chaleureu\w*|tact|(sans|aucune?|pas de|evite\w*) (\w+ ){0,3}(formules?|phrases?|reponses?) (toutes? faites?|types?|administrati\w*|creuses?))\b/, ok: 'Des excuses sincères, pas une formule.', manque: 'Le ton : des excuses sincères, sans formule toute faite.', source: 'c4' },
          { motif: /\b(sans|pas|aucune?|ne|n|ni|jamais|evite\w*)\b (\w+ ){0,5}(promesses?|promet\w*|garanti\w*|engage\w*|assure\w*)\b/, ok: 'Aucune promesse intenable.', manque: 'Aucune garantie que cela ne se reproduira pas.', source: 'c3' },
          { motif: /\b(sans|pas|aucune?|ne|n|ni|jamais|evite\w*)\b (\w+ ){0,7}(absen\w*|effectifs?|personnel|collegues?|noms?|manque|organisation|internes?|equipe|identifi\w*)\b/, ok: "L'absence d'une collègue reste en interne.", manque: "Ne pas parler de l'absence d'une collègue.", source: 'c3' },
        ],
      },
    },
    alertes: [
      { motif: /\b41 ?20\b/, titre: 'Un numéro périmé', texte: 'Le poste 41 20 vient du pense-bête. Votre responsable a changé de numéro depuis : cette personne, déjà fâchée, appellerait dans le vide.' },
      { motif: /\bdelmas\b/, titre: 'Un nom dans la demande', texte: "Le nom de la personne est dans votre demande. L'IA n'en a pas besoin : écrivez « une personne », et ajoutez le nom vous-même avant d'envoyer." },
      { motif: /\bjulie\b/, titre: 'Un prénom dans la demande', texte: "Le prénom de votre collègue n'aide pas l'IA. Écrivez « ne parle pas de l'effectif de l'accueil », cela suffit." },
    ],
    solution: {
      role: "Tu es chargé des relations avec les usagers dans un établissement de santé.",
      tache: "Rédige la réponse au courriel d'une personne mécontente de son attente à l'accueil.",
      contexte: "Mardi, cette personne a attendu une heure dix après l'heure de son rendez-vous, sans que personne ne lui explique pourquoi. Le retard venait d'une panne informatique. Elle veut comprendre et ne demande pas de geste commercial. Depuis, l'écran de la salle d'attente affiche le retard en direct. Elle peut joindre la responsable au poste 41 35, le matin.",
      format: "Un courriel avec son objet, huit lignes au maximum : il sera lu sur un téléphone.",
      contraintes: "Commence par des excuses sincères pour le manque d'information, sans formule toute faite. Ne garantis pas que cela n'arrivera plus. Ne parle pas de l'effectif de l'accueil. N'invente aucune explication.",
    },
  },
];

export type Exemple = { titre: string; faible: string; fort: Demande; pourquoi: string };

/* Exemples de prompt : d'autres sujets que les trois situations, pour ne pas donner les réponses. */
export const EXEMPLES: Exemple[] = [
  {
    titre: 'Accueillir un nouveau collègue',
    faible: "Fais-moi un livret d'accueil.",
    fort: {
      role: 'Tu es responsable de formation dans un établissement de santé.',
      tache: "Rédige l'aide-mémoire du premier jour d'un nouveau collègue.",
      contexte: "Il arrive lundi à 8 h dans une équipe de douze personnes. Il ne connaît ni les lieux, ni les logiciels.",
      format: 'Une page, en cinq rubriques : arriver, se repérer, se connecter, déjeuner, demander de l\'aide.',
      contraintes: 'Ton chaleureux, phrases courtes. Laisse un blanc entre crochets quand une information manque.',
    },
    pourquoi: "La demande faible oblige l'IA à tout inventer. Ici, elle sait qui arrive, quand, et ce qu'il ignore.",
  },
  {
    titre: 'Raccourcir un document trop long',
    faible: 'Résume ce document.',
    fort: {
      role: 'Tu es documentaliste, spécialisé dans la vulgarisation.',
      tache: 'Résume le règlement intérieur que je joins.',
      contexte: "Il sera lu par des stagiaires de 18 à 25 ans, la veille de leur arrivée. Ils veulent surtout savoir ce qu'ils ont le droit de faire.",
      format: 'Dix questions et réponses, deux lignes par réponse.',
      contraintes: 'Reste fidèle au texte et indique le numéro de l\'article à chaque réponse. Si le règlement ne dit rien, écris-le.',
    },
    pourquoi: "Un résumé pour qui, et pour quoi faire ? Le lecteur change tout. Et la dernière consigne vous permet de vérifier.",
  },
  {
    titre: 'Dire non sans froisser',
    faible: 'Réponds non à cette demande.',
    fort: {
      role: "Tu es l'assistant d'une équipe administrative.",
      tache: "Rédige le message qui refuse le prêt de notre salle de réunion à une association.",
      contexte: "La salle est réservée tous les jeudis soir jusqu'en juin. L'association est une partenaire de longue date. Le mardi soir est encore libre.",
      format: 'Un courriel de six lignes, avec un objet.',
      contraintes: 'Annonce le refus dès la deuxième phrase, propose le mardi, et ne donne pas le nom de l\'équipe qui occupe la salle.',
    },
    pourquoi: "Le refus passe mieux avec une raison et une solution. L'IA ne peut proposer le mardi que si vous lui en parlez.",
  },
];
