/* Contenu de l'atelier RTCFC : trois situations de service et un cas clinique,
   chacun avec un dossier de quatre pièces. Personnes et données fictives.
   Les informations sont volontairement mélangées : aucune pièce ne correspond à une seule lettre,
   chaque dossier contient du bruit, une information périmée et un piège : une identité liée à une information de santé.
   Un prénom seul, sans information de santé, n'est jamais une erreur.
   Les faits médicaux du cas clinique renvoient aux `sources` du cas. */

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
  | { id: string; type: 'carnet'; titre: string; texte: string[] }
  | { id: string; type: 'labo'; titre: string; patient: string; lignes: { nom: string; valeur: string; repere: string; haut?: boolean }[] };

/** Un repère : ce que la correction cherche dans une case. `motif` s'applique au texte normalisé
    (minuscules, sans accents, espaces simples). `source` : pièce(s) où se trouvait l'information. */
export type Repere = { ok: string; manque: string; motif: RegExp; source?: string };

export type Grille = { reperes: Repere[]; plein: number; moyen: number };

export type Alerte = { motif: RegExp; sauf?: RegExp; titre: string; texte: string; /** Donnée de santé nominative : avertissement renforcé. */ sante?: boolean };

export type Cas = {
  id: string;
  image: string;
  etiquette?: string;
  verbe: string;
  titre: string;
  resume: string;
  situation: string;
  /** Ce que l'apprenant doit obtenir, affiché en grand au-dessus du dossier. */
  objectif: string;
  /** Ce que l'IA écrira : « Rédigez le prompt qui demande à l'IA d'écrire ... » */
  production: string;
  pieces: Piece[];
  indices: Record<Champ, string>;
  grille: Record<Champ, Grille>;
  /** Informations périmées, données personnelles ou de santé nominatives : chacune retire des points (voir MALUS). */
  alertes: Alerte[];
  solution: Demande;
  sources?: { nom: string; url: string }[];
};

const LIEU = /\b(etablissement|hopital|clinique|ehpad|sante|cabinet|service|centre|medico|soins?|medical[es]*)\b/;

export const CAS: Cas[] = [
  {
    id: 'reserve',
    image: '/atelier/img/reserve.webp',
    verbe: 'Prévenir',
    titre: 'La réserve se vide',
    resume: 'Informer toute une équipe de soins, sans la noyer.',
    situation: "Le matériel de soins ne sera plus livré tous les jours.",
    objectif: "Prévenir toute l'équipe de soins.",
    production: 'ce message',
    pieces: [
      {
        id: 'p1', type: 'courriel', titre: 'Le courriel', de: 'Service logistique', objet: 'Inventaire du magasin',
        texte: [
          "Bonjour, l'inventaire du magasin central débutera le 8 mars, pour trois semaines. La livraison quotidienne des compresses, seringues et perfuseurs est suspendue pendant cette période.",
          'Les chariots seront remplis le mardi et le vendredi, avant 7 h. Le circuit des médicaments ne change pas.',
          'Référence interne 2217, bon de transfert joint.',
        ],
      },
      {
        id: 'p2', type: 'messages', titre: 'Les messages', de: 'Samia',
        bulles: [
          { texte: "J'ai eu la logistique. Ils ont du retard, l'inventaire commence le 15 finalement. La durée ne bouge pas." },
          { moi: true, texte: 'Et si on manque de perfuseurs un dimanche ?' },
          { texte: "Comme M. André Tissot, dimanche dernier ? Sa perfusion d'antibiotiques pour sa pneumonie est passée avec trois heures de retard." },
          { texte: "Il y a l'armoire de dépannage, au deuxième étage, ouverte jour et nuit. On note juste ce qu'on prend. Tu préviens tout le monde ? Les infirmières sont en première ligne, mais l'équipe de nuit et les intérimaires aussi." },
        ],
      },
      {
        id: 'p3', type: 'postit', titre: 'Le pense-bête',
        texte: ["L'an dernier : deux pages sur l'inventaire. Personne ne les a lues !", 'Devant le chariot de soins, on a dix secondes. Pas plus.'],
      },
      {
        id: 'p4', type: 'vocal', titre: 'Le message vocal', de: 'Karim', duree: '0:24',
        texte: [
          "Pour les questions, ils appellent la logistique, poste 41 20. Et pitié, pas mon portable comme la dernière fois, le 06 39 98 12 34 : j'ai eu des appels à minuit.",
          "Ah, et la dernière note parlait de gaspillage. Les infirmières l'ont prise pour elles, alors qu'elles n'y sont pour rien.",
        ],
      },
    ],
    indices: {
      role: 'Dans un établissement de santé, qui sait écrire un message que toute une équipe lit ?',
      tache: "Samia vous demande de prévenir tout le monde. Avec quoi, et à propos de quoi ?",
      contexte: "Qu'est-ce qui change, à partir de quand, pour combien de temps, pour qui, et que faire si l'on manque de matériel ? Attention, une date a changé.",
      format: 'Relisez le pense-bête : où ce message sera-t-il lu, et en combien de temps ?',
      contraintes: 'Karim vous donne deux leçons tirées de la dernière fois.',
    },
    grille: {
      role: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(communica\w*|cadre|assistant\w*|secretaire|responsable|charge\w*|redact\w*|logisti\w*|coordinat\w*|gestionnaire|expert\w*|infirmier\w*)\b/, ok: 'Le métier est clair.', manque: "Donnez un métier à l'IA, par exemple cadre de santé." },
          { motif: new RegExp(LIEU.source + '|\\b(interne|equipes?|infirmier\\w*)\\b'), ok: 'Le lieu ou le public est précisé.', manque: 'Précisez où : un service de soins, un établissement de santé...' },
        ],
      },
      tache: {
        plein: 3, moyen: 2,
        reperes: [
          { motif: /\b(redige\w*|ecri[st]\w*|prepare\w*|cree\w*|concoi\w*|propose\w*|formule\w*|produi\w*|realise\w*|fais)\b/, ok: "Le verbe d'action est là.", manque: 'Commencez par un verbe : rédige, écris, prépare.' },
          { motif: /\b(affiche\w*|note|message|information|annonce|memo|courriel|mail|texte|communication|mot)\b/, ok: "On sait ce que l'IA doit produire.", manque: 'Nommez le résultat attendu : une affiche, une note, un message.' },
          { motif: /\b(livr\w*|materiel|reapprovisionn\w*|approvisionn\w*|reserve|inventaire|stocks?|chariots?|compresses|perfuseurs|seringues|commandes?)\b/, ok: 'Le sujet est nommé.', manque: 'Dites de quoi parle le message : la livraison du matériel de soins.' },
        ],
      },
      contexte: {
        plein: 4, moyen: 2,
        reperes: [
          { motif: /\b15 (mars|mar)\b|\b(le|du|au|des le) 15\b|\bquinze mars\b/, ok: 'La bonne date : le 15 mars.', manque: 'La date de début, dans sa dernière version.', source: 'p2' },
          { motif: /\b(3|trois) semaines?\b|\b21 jours\b/, ok: "La durée de l'inventaire.", manque: 'La durée : trois semaines.', source: 'p1' },
          { motif: /\bmardis?\b.{0,30}\bvendredis?\b/, ok: 'Les nouveaux jours de livraison.', manque: 'Les nouveaux jours de livraison : mardi et vendredi.', source: 'p1' },
          { motif: /\b(armoire|depannage|deuxieme etage|2e etage)\b/, ok: "La solution en cas de manque.", manque: "La solution en cas de manque : l'armoire de dépannage du deuxième étage.", source: 'p2' },
          { motif: /\b(nuit|interimaires?|infirmier\w*|tout le personnel|toute l equipe|toutes les equipes|soignants?|tous les (agents|collegues|salaries|professionnels))\b/, ok: 'Le public visé.', manque: "À qui ça s'adresse : les infirmières d'abord, sans oublier la nuit et les intérimaires.", source: 'p2' },
        ],
      },
      format: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(affiche\w*|a4|a3|une page|1 page|panneau|recto|affichette)\b/, ok: 'Le support est adapté au lieu.', manque: "Le support : une affiche d'une page, à coller sur le chariot.", source: 'p3' },
          { motif: /\b(court\w*|bref|breve|lignes?|mots|puces?|points?|titre|gros caracteres|secondes?|coup d oeil|concis\w*|synthetique|phrases?)\b/, ok: 'La longueur est cadrée.', manque: 'La longueur : quelques lignes, lisibles en dix secondes.', source: 'p3' },
        ],
      },
      contraintes: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(cordial\w*|bienveillan\w*|rassurant\w*|chaleureu\w*|positi\w*|sympa\w*|aimable|neutre|courtois\w*|poli\w*|empathi\w*|(sans|aucun|pas de|ni) (\w+ ){0,3}(reproche\w*|culpabilis\w*|moralis\w*|accus\w*|gaspillage))\b|\bne (\w+ ){0,3}(culpabilis\w*|reproch\w*|accus\w*|parle\w* (\w+ ){0,2}gaspillage)/, ok: 'Le ton est donné.', manque: 'Le ton : la dernière note a été vécue comme un reproche.', source: 'p4' },
          { motif: /\b41 ?20\b|\blogistique\b/, ok: 'Le bon contact pour les questions.', manque: 'Le contact à indiquer : la logistique, poste 41 20.', source: 'p4' },
          { motif: /\b(numeros?|telephones?|portables?|coordonnees|donnees?) (\w+ ){0,2}(personnel\w*|prive\w*|nominati\w*|identifiant\w*)|\b(aucun|sans|pas de) (\w+ ){0,2}(numeros?|portables?|noms?|donnees)\b/, ok: 'Aucune coordonnée personnelle.', manque: 'Aucun numéro personnel ni nom de patient sur le document.', source: 'p4' },
        ],
      },
    },
    alertes: [
      { motif: /\b(le |du |au )?(8|huit|08) mars\b/, sauf: /\b(au lieu|initialement|et non|pas le|plus le|repousse\w*|decale\w*|reporte\w*)\b/, titre: 'Une date périmée', texte: "Vous annoncez le 8 mars, mais Samia a une information plus récente. Avec la mauvaise date, toute l'équipe se trompe d'une semaine." },
      { motif: /06 ?39 ?98/, titre: 'Un numéro personnel', texte: 'Le portable de Karim est dans votre demande. Une coordonnée personnelle ne se confie pas à une IA, même pour lui dire de ne pas la reprendre.' },
      { motif: /\b(tissot|andre)\b/, titre: "La santé d'un patient", sante: true, texte: "L'histoire de M. Tissot explique le problème, mais son nom et sa pneumonie n'ont rien à faire dans une IA grand public. Écrivez « un patient a reçu son traitement en retard », ou n'en parlez pas : l'équipe n'en a pas besoin." },
    ],
    solution: {
      role: 'Tu es cadre de santé dans un service hospitalier.',
      tache: "Rédige une affiche qui prévient l'équipe d'un changement dans la livraison du matériel de soins.",
      contexte: "À partir du 15 mars, et pendant trois semaines, compresses, seringues et perfuseurs n'arriveront que deux fois par semaine : le mardi et le vendredi, avant 7 h. En cas de manque, une armoire de dépannage reste accessible jour et nuit au deuxième étage, à condition de noter ce que l'on prend. Les infirmières sont les premières concernées. L'équipe de nuit et les intérimaires doivent aussi le savoir. Rien ne change pour les médicaments.",
      format: "Une page A4 à fixer sur le chariot de soins : un titre, puis cinq lignes au maximum. On doit tout comprendre en dix secondes.",
      contraintes: "Ton cordial, sans aucun reproche ni allusion au gaspillage. Pour les questions, renvoie vers la logistique, poste 41 20. Aucun nom de patient ni numéro personnel. N'ajoute aucune information que je ne t'ai pas donnée.",
    },
  },
  {
    id: 'reunion',
    image: '/atelier/img/reunion.webp',
    verbe: 'Résumer',
    titre: 'La réunion a débordé',
    resume: "Tirer l'essentiel d'une heure de réunion de service.",
    situation: "La réunion de service est partie dans tous les sens, et vos notes aussi.",
    objectif: "Obtenir un document que chacun lira jusqu'au bout.",
    production: 'ce document',
    pieces: [
      {
        id: 'r1', type: 'carnet', titre: 'Vos notes',
        texte: [
          "Machine à café en panne : on y passe un quart d'heure",
          'Roulement : deux infirmières volontaires tournent entre médecine et chirurgie, quatre semaines chacune. Essai dès le 1er avril',
          'Compresses et perfuseurs : rupture tous les lundis ! Paul passe à deux commandes par semaine avant le 15 avril',
          'Paul et Luc pas d\'accord sur le traitement de Mme Odette Lambert, insuffisance cardiaque. Le ton monte',
          "Formation aux gestes d'urgence : on en parle... on verra",
        ],
      },
      {
        id: 'r2', type: 'courriel', titre: 'Le courriel', de: 'Hélène, infirmière', objet: 'Absente mardi',
        texte: [
          "Bonjour, j'étais de repos. Tu peux me dire ce qui change pour moi, et à partir de quand ?",
          "Le dernier compte rendu faisait quatre pages, j'ai abandonné à la deuxième. L'équipe d'à côté met tout dans trois colonnes : on voit d'un coup d'œil qui fait quoi, et pour quand.",
        ],
      },
      {
        id: 'r3', type: 'messages', titre: 'Les messages', de: 'Nadia, chirurgie',
        bulles: [
          { texte: "Pour le roulement, quatre semaines, c'est trop court pour prendre ses marques en chirurgie. On s'est mis d'accord sur six." },
          { moi: true, texte: 'Merci, je corrige.' },
          { texte: "Et la formation, on n'a rien tranché, hein. Luc est persuadé que c'est fait." },
        ],
      },
      {
        id: 'r4', type: 'vocal', titre: 'Le message vocal', de: 'Votre responsable', duree: '0:19',
        texte: [
          "Je transmets ton document à la direction jeudi. Elle n'est pas soignante : si tu écris IDE, PSE et SSPI, elle m'appelle.",
          "Et ce qui s'est dit entre Paul et Luc sur cette patiente, ça reste dans la pièce.",
        ],
      },
    ],
    indices: {
      role: "Qui, d'habitude, transforme une discussion en document clair ?",
      tache: "Hélène ne veut pas savoir ce qui s'est dit. Que veut-elle savoir ?",
      contexte: "Qu'est-ce qui a été décidé, pour quand, et qui va lire ? Attention, une durée a été corrigée.",
      format: "Hélène vous décrit, sans le dire, le document qu'elle aimerait recevoir.",
      contraintes: "Qu'est-ce qui ne doit pas sortir de la pièce, et qu'est-ce que l'IA risque d'inventer ?",
    },
    grille: {
      role: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(secretaire|assistant\w*|redact\w*|cadre|coordinat\w*|responsable|charge\w*|expert\w*|rapporteur\w*|infirmier\w*)\b/, ok: 'Le métier est clair.', manque: "Donnez un métier à l'IA, par exemple secrétaire de séance." },
          { motif: new RegExp(LIEU.source + '|\\b(seance|reunions?|synthese\\w*|comptes? rendus?|equipes?|direction)\\b'), ok: 'Sa spécialité est précisée.', manque: 'Précisez sa spécialité : habitué aux comptes rendus, dans un service de soins...' },
        ],
      },
      tache: {
        plein: 3, moyen: 2,
        reperes: [
          { motif: /\b(redige\w*|ecri[st]\w*|resume\w*|synthetise\w*|prepare\w*|transforme\w*|extrai\w*|liste\w*|etabli\w*|fais|reprend\w*|mets)\b/, ok: "Le verbe d'action est là.", manque: 'Commencez par un verbe : rédige, résume, extrais.' },
          { motif: /\b(comptes? rendus?|releve|synthese|resume|recapitulatif|bilan|document|tableau)\b/, ok: "On sait ce que l'IA doit produire.", manque: 'Nommez le résultat attendu : un compte rendu, un relevé.' },
          { motif: /\b(decisions?|decide\w*|actions?|qui fait quoi|ce qui change|a faire)\b/, ok: 'Vous visez les décisions, pas la discussion.', manque: "Dites ce qu'il faut retenir : les décisions, pas les échanges.", source: 'r2' },
        ],
      },
      contexte: {
        plein: 4, moyen: 2,
        reperes: [
          { motif: /\b(roulement|rotations?|tournent|alternen\w*|changements? de service)\b/, ok: 'Le roulement entre les deux services.', manque: 'La première décision : le roulement entre médecine et chirurgie.', source: 'r1' },
          { motif: /\b(6|six) semaines\b/, ok: 'La bonne durée : six semaines.', manque: 'La durée du roulement, dans sa dernière version.', source: 'r3' },
          { motif: /\b(1er|premier|1) avril\b/, ok: 'La date de début, le 1er avril.', manque: 'La date de début du roulement.', source: 'r1' },
          { motif: /\b(compresses?|perfuseurs?|commandes?|ruptures?|materiel|reapprovisionn\w*|approvisionn\w*)\b/, ok: 'Le réapprovisionnement.', manque: 'La deuxième décision : deux commandes de matériel par semaine, avant le 15 avril.', source: 'r1' },
          { motif: /\b(formation|gestes d urgence)\b/, ok: 'Le sujet resté ouvert.', manque: "Le sujet resté sans décision : la formation aux gestes d'urgence.", source: 'r3' },
          { motif: /\b(absent\w*|direction|de repos|n (y )?etai\w* pas)\b/, ok: 'Les lecteurs sont identifiés.', manque: 'Qui va lire : les absents, puis la direction.', source: 'r4' },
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
          { motif: /\b(sigles?|jargon|abreviations?|acronymes?|langage (simple|clair|courant)|mots simples|termes (medicaux|techniques)|comprehensible\w*)\b/, ok: 'Lisible par la direction.', manque: "Pas de sigle : la direction n'est pas soignante.", source: 'r4' },
          { motif: /\b(tensions?|desaccords?|conflits?|disputes?|confidentiel\w*|accrochages?|altercations?|echanges? (vifs?|tendus?)|differends?|discussions? (entre|privee?s?)|entre collegues|week ends?|neutre|factuel\w*)\b/, ok: 'Le désaccord reste dans la pièce.', manque: 'Rien sur le désaccord entre collègues.', source: 'r4' },
          { motif: /\b(invente\w*|n ajoute\w*|suppose\w*|deduis\w*|non (decide\w*|tranche\w*)|pas (ete )?(decide\w*|tranche\w*)|sans decision|a (trancher|decider|confirmer)|en suspens|reste\w* ouvert\w*|uniquement (les|ce)|en attente)\b/, ok: "L'IA sait ce qu'elle ne doit pas inventer.", manque: "Demandez de signaler ce qui n'est pas décidé, sans rien inventer.", source: 'r3' },
        ],
      },
    },
    alertes: [
      { motif: /\b(4|quatre) semaines\b/, sauf: /\b(6|six) semaines\b/, titre: 'Une durée périmée', texte: 'Vous avez repris quatre semaines, comme dans vos notes. Nadia a corrigé depuis : les infirmières recevraient un planning faux.' },
      { motif: /\b(lambert|odette)\b/, titre: "La santé d'une patiente", sante: true, texte: "Mme Lambert est nommée dans votre demande. Avec sa maladie ou son traitement, c'est une donnée de santé, à ne jamais confier à une IA grand public. Écrivez « ne mentionne aucun désaccord entre collègues » : cela suffit." },
    ],
    solution: {
      role: 'Tu es secrétaire de séance dans un service de soins, habitué à rédiger des comptes rendus clairs.',
      tache: "Rédige le compte rendu de notre réunion de service en ne gardant que les décisions prises.",
      contexte: "Deux décisions. Un roulement entre la médecine et la chirurgie, à l'essai à partir du 1er avril, avec deux infirmières volontaires et des périodes de six semaines. Et deux commandes de compresses et de perfuseurs par semaine au lieu d'une, mises en place avant le 15 avril par le responsable des commandes, parce que le matériel manque le lundi. La formation aux gestes d'urgence a été évoquée, sans décision. Le document sera lu par les collègues absents, puis par la direction, qui n'est pas soignante.",
      format: "Un tableau à trois colonnes : la décision, qui s'en occupe, pour quand. Une page au maximum, avec une ligne à part pour ce qui reste à décider.",
      contraintes: "Aucun sigle, des mots simples. Ne mentionne aucun désaccord entre collègues. N'invente rien : si une information manque, écris « à préciser ».",
    },
  },
  {
    id: 'colere',
    image: '/atelier/img/colere.webp',
    verbe: 'Répondre',
    titre: "Le courriel de l'infirmière en colère",
    resume: 'Répondre avec tact, sans promettre la lune.',
    situation: "Vous êtes responsable du service. Une infirmière a encore perdu un jour de repos, et elle vous l'écrit.",
    objectif: "Lui répondre aujourd'hui, sans dire n'importe quoi.",
    production: 'cette réponse',
    pieces: [
      {
        id: 'c1', type: 'courriel', titre: 'Le courriel reçu', de: 'Sandrine Vasseur, infirmière', objet: 'Encore un repos supprimé !',
        texte: [
          "C'est la troisième fois ce mois-ci qu'on me rappelle sur un jour de repos. Et cette fois, je l'ai su par une collègue, la veille au soir. Personne n'a pris la peine de m'appeler.",
          "J'avais promis cette journée à ma fille. Je ne demande pas de prime, je veux comprendre. Et je veux que vous me garantissiez que cela n'arrivera plus.",
        ],
      },
      {
        id: 'c2', type: 'carnet', titre: 'Le cahier du service',
        texte: [
          'Week-end : deux absences imprévues, dont Julie Perrin, en arrêt pour une hernie discale',
          'Remplaçante annulée vendredi à 17 h',
          'Livraison de gants reçue',
          'Planning refait dans l\'urgence, affiché en salle de soins. Appels : pas eu le temps',
        ],
      },
      {
        id: 'c3', type: 'messages', titre: 'Les messages', de: 'La directrice des soins',
        bulles: [
          { texte: "J'ai lu son courriel. On lui doit des excuses, surtout pour le silence. Mais on ne garantit rien : une absence, ça peut revenir." },
          { moi: true, texte: 'Je lui explique pour Julie ?' },
          { texte: "Surtout pas, sa santé ne regarde personne. Dis-lui plutôt que désormais, tout changement passe par un appel, et avec son accord. Et je la reçois si elle veut. Jeudi à 14 h, je ne suis plus libre mardi." },
        ],
      },
      {
        id: 'c4', type: 'postit', titre: 'Le pense-bête',
        texte: [
          'Directrice des soins : entretien possible mardi à 11 h',
          'Notre réponse type « Nous avons bien pris note de votre remarque » : le dernier collègue a réécrit, deux fois plus fâché.',
          "Elle lira ça sur son téléphone, entre deux soins. S'il faut faire défiler, c'est raté.",
        ],
      },
    ],
    indices: {
      role: "Qui, dans un service de soins, répond à une infirmière sur son planning ?",
      tache: 'Il faut répondre, oui. Mais à quoi, et par quel moyen ?',
      contexte: "Que lui est-il arrivé, pourquoi, et qu'est-ce qui change maintenant ? Vérifiez le jour du rendez-vous.",
      format: 'Où, et sur quel appareil, votre réponse sera-t-elle lue ?',
      contraintes: 'Elle réclame une garantie, la directrice la refuse. Et une réponse type a déjà mal tourné.',
    },
    grille: {
      role: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(cadre|responsable|charge\w*|secretaire|assistant\w*|mediat\w*|manager|directeur|directrice|redact\w*|expert\w*|conseill\w*|communica\w*)\b/, ok: 'Le métier est clair.', manque: "Donnez un métier à l'IA, par exemple cadre de santé." },
          { motif: new RegExp(LIEU.source + '|\\b(equipes?|infirmier\\w*|ressources humaines|soignants?)\\b'), ok: 'Le lieu ou la spécialité est précisé.', manque: 'Précisez où : un service de soins, un établissement de santé...' },
        ],
      },
      tache: {
        plein: 3, moyen: 2,
        reperes: [
          { motif: /\b(redige\w*|ecri[st]\w*|repond\w*|prepare\w*|formule\w*|propose\w*|fais)\b/, ok: "Le verbe d'action est là.", manque: 'Commencez par un verbe : rédige, réponds.' },
          { motif: /\b(reponse|courriel|mail|e mail|email|message|lettre|courrier)\b/, ok: "On sait ce que l'IA doit produire.", manque: 'Nommez le résultat attendu : une réponse, un courriel.' },
          { motif: /\b(mecontent\w*|colere|reclamation|plainte|plaint|repos|rappel\w*|planning|fache\w*|enerve\w*)\b/, ok: 'Le motif est nommé.', manque: 'Dites à quoi on répond : la colère après un repos supprimé.', source: 'c1' },
        ],
      },
      contexte: {
        plein: 4, moyen: 2,
        reperes: [
          { motif: /\b(troisieme|3e|3eme|trois fois|3 fois|plusieurs fois|a repetition)\b/, ok: 'Ce qui se répète.', manque: "Ce n'est pas la première fois : la troisième ce mois-ci.", source: 'c1' },
          { motif: /\b(par une collegue|la veille|sans (\w+ ){0,4}(appel\w*|prevenir|prevenue?|explication\w*)|personne (\w+ ){0,5}(appel\w*|prevenu\w*|prevenir)|(pas|jamais) (ete )?(appel\w*|prevenu\w*|informe\w*)|silence|aucun appel)\b/, ok: 'Le vrai reproche : personne ne l\'a appelée.', manque: "Ce qui l'a vraiment blessée : elle l'a su par une collègue.", source: 'c1' },
          { motif: /\b(absences?|remplacante?|remplacement|imprevu\w*|sous effectif|manque de personnel)\b/, ok: 'La cause du rappel.', manque: 'La cause : des absences imprévues et une remplaçante annulée.', source: 'c2' },
          { motif: /\b(desormais|dorenavant|a l avenir|nouvelle regle|(son|leur|votre) accord|(par|passe\w*) (un )?(appel|telephone))\b/, ok: 'Ce qui change maintenant.', manque: 'Ce qui change : un appel et son accord avant toute modification.', source: 'c3' },
          { motif: /\bjeudi\b/, ok: "Le bon rendez-vous : jeudi.", manque: "L'entretien proposé, dans sa dernière version.", source: 'c3' },
        ],
      },
      format: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(courriel|mail|e mail|email|message|objet)\b/, ok: 'Le support est nommé.', manque: 'Le support : un courriel, avec son objet.', source: 'c1' },
          { motif: /\b(court\w*|bref|breve|lignes?|mots|paragraphes?|phrases?|(?<!par )telephone|smartphone|sans (\w+ )?defiler|concis\w*)\b/, ok: 'La longueur est cadrée.', manque: 'La longueur : lisible sur un téléphone, sans défiler.', source: 'c4' },
        ],
      },
      contraintes: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(excus\w*|desole\w*|empathi\w*|sincer\w*|humain\w*|chaleureu\w*|tact|(sans|aucune?|pas de|evite\w*) (\w+ ){0,3}(formules?|phrases?|reponses?) (toutes? faites?|types?|administrati\w*|creuses?))\b/, ok: 'Des excuses sincères, pas une formule.', manque: 'Le ton : des excuses sincères, sans formule toute faite.', source: 'c4' },
          { motif: /\b(sans|pas|aucune?|ne|n|ni|jamais|evite\w*)\b (\w+ ){0,5}(promesses?|promet\w*|garanti\w*|engage\w*|assure\w*)\b/, ok: 'Aucune promesse intenable.', manque: 'Aucune garantie que cela ne se reproduira pas.', source: 'c3' },
          { motif: /\b(sans|pas|aucune?|ne|n|ni|jamais|evite\w*)\b (\w+ ){0,7}(sante|collegues?|noms?|arrets?|medica\w*|motifs?|identite|qui (est|etait) absent\w*|absentes?|raisons?)\b/, ok: "La santé d'une collègue reste confidentielle.", manque: "Ne rien dire de la santé d'une collègue.", source: 'c3' },
        ],
      },
    },
    alertes: [
      { motif: /\bmardi\b/, sauf: /\bjeudi\b/, titre: 'Un rendez-vous périmé', texte: "Le mardi à 11 h vient du pense-bête. La directrice des soins n'est plus libre ce jour-là : une infirmière déjà fâchée trouverait porte close." },
      { motif: /\bvasseur\b|^(?!.*\b(arret|hernie|dos|malad\w*)\b).*\bperrin\b/, titre: 'Un nom complet dans la demande', texte: "Le nom de famille d'une infirmière est dans votre demande. L'IA n'en a pas besoin : un prénom ou « une infirmière » suffit, et vous ajoutez le reste vous-même avant d'envoyer." },
      { motif: /\b(julie|perrin)\b.{0,80}\b(arret|hernie|dos|malad\w*|operee?)\b|\b(arret|hernie|dos|malad\w*|operee?)\b.{0,80}\b(julie|perrin)\b/, titre: "La santé d'une collègue", sante: true, texte: "Vous reliez Julie à son arrêt ou à sa maladie. Son prénom seul ne pose pas de problème, mais avec une information de santé, si. Ne la confiez jamais à une IA grand public : écrivez « une absence imprévue », cela suffit." },
    ],
    solution: {
      role: 'Tu es cadre de santé dans un service hospitalier.',
      tache: "Rédige la réponse au courriel d'une infirmière en colère après la suppression d'un jour de repos.",
      contexte: "C'est son troisième rappel du mois. Elle l'a découvert la veille, par une collègue, sans aucun appel de notre part. Nous avons dû faire face à des absences imprévues, et le remplacement prévu a été annulé. Elle veut comprendre et ne réclame pas d'argent. Désormais, un changement de planning se fera par téléphone, avec l'accord de la personne. La directrice des soins peut la recevoir jeudi à 14 h.",
      format: 'Un courriel avec son objet, huit lignes au maximum : elle le lira sur son téléphone, entre deux soins.',
      contraintes: "Commence par des excuses sincères pour l'absence d'appel, sans formule toute faite. Ne garantis pas que cela n'arrivera plus. Ne donne ni le nom ni la raison des absents. N'invente aucune explication.",
    },
  },
  {
    id: 'clinique',
    image: '/atelier/img/clinique.webp',
    etiquette: 'Cas clinique',
    verbe: 'Expliquer',
    titre: "L'annonce du résultat",
    resume: 'Aider un patient à comprendre son diabète, et la suite.',
    situation: "Vous êtes médecin généraliste. Vous venez d'annoncer un diabète de type 2, et votre patient n'a presque rien retenu.",
    objectif: "Préparer la fiche que vous relirez, puis lui remettrez.",
    production: 'cette fiche',
    pieces: [
      {
        id: 'g1', type: 'labo', titre: "Le résultat d'analyses", patient: 'M. Gérard Morel, né le 14/03/1964',
        lignes: [
          { nom: 'Glycémie à jeun', valeur: '1,41 g/L', repere: '0,70 à 1,10', haut: true },
          { nom: 'HbA1c', valeur: '7,4 %', repere: '4,0 à 6,0', haut: true },
          { nom: 'DFG estimé', valeur: '94 mL/min', repere: 'plus de 90' },
          { nom: 'TSH', valeur: '2,1 mUI/L', repere: '0,4 à 4,0' },
          { nom: 'Hémoglobine', valeur: '14,8 g/dL', repere: '13,0 à 17,0' },
        ],
      },
      {
        id: 'g2', type: 'messages', titre: 'Les messages', de: "Léa, l'infirmière du cabinet",
        bulles: [
          { texte: "J'ai relu ton plan. Pour un début de traitement, on refait l'HbA1c à 3 mois, pas à 6." },
          { moi: true, texte: 'Exact, je corrige. Tu peux le voir ?' },
          { texte: "Oui, pour parler repas et marche à pied. Qu'il vienne avec sa femme, c'est elle qui cuisine." },
        ],
      },
      {
        id: 'g3', type: 'carnet', titre: 'Vos notes de consultation',
        texte: [
          'Deuxième glycémie élevée en un mois : diabète de type 2 confirmé',
          'Metformine au milieu du repas. On monte par paliers, sinon gare au ventre',
          "À prévoir : fond d'œil, analyse d'urines",
          'Prise de sang de contrôle dans 6 mois',
          'Genou droit : va mieux',
        ],
      },
      {
        id: 'g4', type: 'vocal', titre: 'Le message vocal', de: 'Votre secrétaire', duree: '0:31',
        texte: [
          "Votre patient a rappelé. Il a entendu « diabète », et après, plus rien. Sa mère y a perdu une jambe, et il se voit déjà sous insuline la semaine prochaine.",
          "Il voudrait un papier à lire avec sa femme. Mais il oublie toujours ses lunettes. Et le dernier papier, avec « hémoglobine glyquée » partout, il l'a jeté. Ah, et les doses, laissez-les sur l'ordonnance, puisqu'elles vont changer.",
        ],
      },
    ],
    indices: {
      role: "Qui doit parler à ce patient, et avec quel talent particulier ?",
      tache: "Il a demandé quelque chose de précis à votre secrétaire. Et sur quel sujet ?",
      contexte: "Ce qu'il a, le traitement qui commence, les prochaines étapes, et ce qui lui fait peur. Sans son identité. Attention, un délai a été corrigé.",
      format: "Il oublie ses lunettes, et il a jeté le dernier papier. Qu'en déduisez-vous ?",
      contraintes: "Quels mots éviter, quel ton prendre, et qu'est-ce qui doit rester sur l'ordonnance ?",
    },
    grille: {
      role: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(medecin|generaliste|docteur|infirmier\w*|diabetologue|redact\w*|expert\w*|educat\w*|pedagogue|assistant\w*|soignante?)\b/, ok: 'Le métier est clair.', manque: "Donnez un métier à l'IA, par exemple médecin généraliste." },
          { motif: new RegExp(LIEU.source + '|\\b(generaliste|diabetologue|pedagog\\w*|vulgaris\\w*|patients?|expliqu\\w*|mots simples|therapeutique)\\b'), ok: 'Sa spécialité est précisée.', manque: "Précisez son talent : habitué à expliquer la médecine avec des mots simples." },
        ],
      },
      tache: {
        plein: 3, moyen: 2,
        reperes: [
          { motif: /\b(redige\w*|ecri[st]\w*|prepare\w*|cree\w*|expliqu\w*|formule\w*|propose\w*|produi\w*|fais)\b/, ok: "Le verbe d'action est là.", manque: 'Commencez par un verbe : rédige, explique, prépare.' },
          { motif: /\b(fiche|document|papier|feuille|texte|explications?|support|courrier|lettre|message|brochure)\b/, ok: "On sait ce que l'IA doit produire.", manque: 'Nommez le résultat attendu : une fiche, un document pour le patient.', source: 'g4' },
          { motif: /\b(diabete|diabetique|diagnostic|resultats?|annonce|maladie)\b/, ok: 'Le sujet est nommé.', manque: "Dites de quoi parle la fiche : l'annonce d'un diabète de type 2.", source: 'g3' },
        ],
      },
      contexte: {
        plein: 5, moyen: 3,
        reperes: [
          { motif: /\bdiabete\b.{0,12}\btype (2|deux)\b|\bdt2\b/, ok: 'Le diagnostic.', manque: 'Le diagnostic exact : diabète de type 2, confirmé.', source: 'g3' },
          { motif: /\b(hba1c|glyquee|glycemies?|sucre|7 4|1 41|prises? de sang (\w+ ){0,3}confirm\w*)\b/, ok: "Le résultat d'analyses.", manque: "Le résultat utile, parmi les cinq du laboratoire.", source: 'g1' },
          { motif: /\bmetformine\b/, ok: 'Le traitement qui commence.', manque: 'Le traitement : la metformine, et comment la prendre.', source: 'g3' },
          { motif: /\b(insuline|jambe|amput\w*|peurs?|inquiet\w*|crain\w*|angoiss\w*|effray\w*)\b/, ok: "Ce qui l'inquiète.", manque: "Sa peur : l'insuline, et ce qui est arrivé à sa mère.", source: 'g4' },
          { motif: /\b(fond d oeil|urines?|urinaire|ophtalmo\w*|yeux)\b/, ok: 'Les examens à prévoir.', manque: "Les examens à prévoir : fond d'œil et analyse d'urines.", source: 'g3' },
          { motif: /\b(3|trois) mois\b/, ok: 'Le bon délai de contrôle : trois mois.', manque: 'Le délai du prochain contrôle, dans sa dernière version.', source: 'g2' },
          { motif: /\b(femme|epouse|conjointe|infirmiere)\b/, ok: "Les personnes qui l'accompagnent.", manque: "Qui l'accompagne : sa femme, et l'infirmière du cabinet.", source: 'g2' },
        ],
      },
      format: {
        plein: 2, moyen: 1,
        reperes: [
          { motif: /\b(une (seule )?page|1 page|recto|a4|fiche|feuille|questions?|rubriques?|titres?|parties|sections?|(?<!par )etapes)\b/, ok: 'La structure est posée.', manque: 'La structure : une page, avec quelques questions en titre.', source: 'g4' },
          { motif: /\b(gros\w*|grands? caracteres|taille|lisible|court\w*|bref|breve|lignes?|phrases?|mots|aere\w*)\b/, ok: 'Il pourra la lire, même sans lunettes.', manque: 'La lisibilité : gros caractères et phrases courtes.', source: 'g4' },
        ],
      },
      contraintes: {
        plein: 3, moyen: 2,
        reperes: [
          { motif: /\b(jargon|mots (simples|de tous les jours|courants)|termes? (medica\w*|techniques?|compliques?|savants?)|vulgaris\w*|comprehensible\w*|langage (simple|clair|courant)|simplement)\b/, ok: 'Des mots que le patient comprendra.', manque: 'Pas de jargon : le dernier papier a fini à la poubelle.', source: 'g4' },
          { motif: /\b(rassur\w*|bienveillan\w*|empathi\w*|calme|doux|douce|alarm\w*|dramatis\w*|sans (\w+ ){0,2}(peur|minimiser|effrayer|inquieter)|humain\w*|chaleureu\w*)\b/, ok: 'Le ton est donné.', manque: 'Le ton : rassurer, sans minimiser la maladie.', source: 'g4' },
          { motif: /\b(doses?|dosages?|posologie|milligrammes|mg|ordonnance|invente\w*|n ajoute\w*|je (\w+ )?(relirai|verifierai|validerai)|(autre|nouveau|nouvel) (traitement|medicament|examen)|verifier)\b/, ok: "Vous gardez la main sur le médical.", manque: "La limite médicale : aucune dose, aucun traitement ajouté par l'IA.", source: 'g4' },
        ],
      },
    },
    alertes: [
      { motif: /\b(6|six) mois\b/, sauf: /\b(3|trois) mois\b/, titre: 'Un délai périmé', texte: "Vous avez repris 6 mois, comme dans vos notes. Votre infirmière a corrigé : au début du traitement, la prise de sang de contrôle se fait à 3 mois." },
      { motif: /\b(morel|gerard)\b|\b14 0?3 (19)?64\b|\b14 mars 1964\b/, titre: 'Un patient identifiable', sante: true, texte: "Le nom ou la date de naissance du patient est dans votre demande. Associée à un diagnostic, son identité ne se confie jamais à une IA grand public. Écrivez « un patient d'une soixantaine d'années »." },
    ],
    solution: {
      role: "Tu es médecin généraliste, et tu sais expliquer la médecine avec des mots de tous les jours.",
      tache: "Rédige la fiche que je remettrai à un patient après l'annonce de son diabète. Je la relirai avant de la donner.",
      contexte: "C'est un homme d'une soixantaine d'années. Deux prises de sang confirment un diabète de type 2, avec une HbA1c à 7,4 %. Il commence la metformine, à avaler au milieu du repas, avec des doses qui augmenteront par étapes pour éviter les troubles digestifs. La suite : un rendez-vous avec l'infirmière du cabinet sur l'alimentation et l'activité physique, un fond d'œil, une analyse d'urines, puis une nouvelle prise de sang dans trois mois. Il craint l'insuline et l'amputation, à cause de l'histoire d'un proche. Il lira la fiche avec son épouse, qui prépare les repas.",
      format: "Une seule page, en gros caractères, avec quatre questions en titre : qu'est-ce que j'ai, à quoi sert ce médicament, que va-t-il se passer maintenant, quand appeler le cabinet. Trois phrases courtes par question.",
      contraintes: "Explique chaque terme médical, ou remplace-le. Ton rassurant, sans minimiser la maladie. N'indique aucune dose : seule l'ordonnance compte. N'ajoute ni traitement ni examen que je n'ai pas cité, et liste à part les points que je dois vérifier.",
    },
    sources: [
      { nom: 'HAS, parcours de soins du diabète de type 2, 2025', url: 'https://www.has-sante.fr/upload/docs/application/pdf/2025-07/parcours_de_soins_du_patient_adulte_vivant_avec_un_diabete_de_type_2_-_guide_2025-07-15_16-42-8_797.pdf' },
      { nom: 'HAS, stratégie thérapeutique, 2024', url: 'https://www.has-sante.fr/upload/docs/application/pdf/2024-06/strategie_therapeutique_du_patient_vivant_avec_un_diabete_de_type_2_-_recommandations.pdf' },
      { nom: 'Assurance Maladie, diagnostic du diabète', url: 'https://www.ameli.fr/assure/sante/themes/diabete-adulte/diabete-symptomes-evolution/diagnostic-diabete' },
      { nom: 'Assurance Maladie, mémo metformine', url: 'https://www.ameli.fr/medecin/sante-prevention/sante-cardiovasculaire/maladies-cardiovasculaires-et-associees/diabete-type-2/memo-metformine' },
    ],
  },
];

export type Exemple = { titre: string; faible: string; fort: Demande; pourquoi: string };

/* Exemples de prompt : d'autres sujets que les situations, pour ne pas donner les réponses. */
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
