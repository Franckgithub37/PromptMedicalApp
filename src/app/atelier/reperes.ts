/* Instants de la voix off (secondes), relevés mot par mot sur public/atelier/audio/introduction-3.mp3.
   Si l'audio change, ces repères sont à relever de nouveau. */
export const T = {
  methode: 0.67,
  cas: 2.25,
  a: 3.18,
  vous: 3.4,
  de: 3.57,
  demander: 3.75,
  s2: 5.55,
  attend: 6.18,
  rediger: 7.57,
  prompt: 8.31,
  rtcfc: 9.96,
  ia: 14.13,
  comprenne: 14.6,
  s3: 16.6,
  quatre: 16.72,
  presentes: 18.0,
  jouer: 18.62,
  s5: 20.02,
  niveau: 21.52,
  debutant: 22.04,
  intermediaire: 23.17,
  s6: 24.43,
  guide: 25.68,
  cases: 27.42,
  role: 30.15,
  tache: 30.98,
  contexte: 31.76,
  format: 32.63,
  contraintes: 33.37,
  ecrivez: 34.5,
  micro: 36.02,
  pouce: 38.17,
  s7: 40.52,
  plus: 41.82,
  fenetre: 42.93,
  discussion: 44.71,
  redigez: 46.42,
  dieses: 49.17,
  s8: 51.83,
  commencez: 53.25,
  refaites: 54.03,
  inter2: 55.07,
  s9: 56.47,
  envoie: 57.77,
  note: 60.07,
  avis: 60.67,
  conseil: 61.42,
  seuil: 63.3,
  valide: 64.44,
  dessous: 65.57,
  ameliorez: 66.3,
  recommencez: 67.27,
  s10: 68.62,
  cinq: 69.29,
  allez: 70.67,
  fin: 72.32,
} as const;

/** Texte de la voix off, pour les lecteurs d'écran. */
export const TEXTE_VOIX = `Vous connaissez la méthode. Maintenant, passons au cas pratique : à vous de demander.
Ce qu'on attend de vous dans cet exercice ? Rédiger un prompt, en respectant le format RTCFC. Assez clair pour que l'IA vous comprenne du premier coup.
Quatre cas différents vous seront présentés. À vous de jouer !
Ensuite, vous allez choisir votre niveau : débutant, ou intermédiaire.
En mode débutant, vous êtes guidé. Vous allez devoir remplir cinq cases, une par lettre de la méthode : le rôle, la tâche, le contexte, le format et les contraintes. Vous écrivez avec vos mots, ou vous dictez avec le micro. Et si vous bloquez, un coup de pouce vous met sur la piste.
En mode intermédiaire, il n'y a plus de cases. Vous êtes devant une fenêtre vide, comme dans une vraie discussion avec l'IA. Vous rédigez toute votre demande vous-même, et c'est vous qui placez les dièses pour séparer chaque partie.
Vous hésitez ? Commencez en débutant, puis refaites le même cas en intermédiaire.
Quand votre demande est prête, vous l'envoyez, et l'IA la corrige. Vous recevez une note, un avis, et un conseil pour chaque lettre. À partir de soixante-quinze sur cent, c'est validé. En dessous, vous améliorez, et vous recommencez.
Comptez cinq minutes par cas. Allez, choisissez votre situation.`;
