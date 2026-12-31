/* Instants de la voix off (secondes), relevés mot par mot sur public/atelier/audio/introduction-4.mp3.
   Si l'audio change, ces repères sont à relever de nouveau. */
export const T = {
  methode: 0.67,
  cas: 2.25,
  a: 3.18,
  vous: 3.40,
  de: 3.57,
  demander: 3.75,
  s2: 5.55,
  attend: 6.18,
  rediger: 7.57,
  prompt: 8.31,
  rtcfc: 9.96,
  ia: 14.13,
  comprenne: 14.60,
  s3: 16.60,
  quatre: 16.72,
  presentes: 18.00,
  jouer: 18.62,
  s6: 19.85,
  cases: 20.97,
  role: 23.70,
  tache: 24.53,
  contexte: 25.31,
  format: 26.18,
  contraintes: 26.92,
  ecrivez: 28.05,
  micro: 29.57,
  pouce: 31.72,
  s9: 33.92,
  envoie: 35.22,
  note: 37.52,
  avis: 38.12,
  conseil: 38.87,
  seuil: 40.75,
  valide: 41.89,
  dessous: 43.02,
  ameliorez: 43.75,
  recommencez: 44.72,
  s10: 46.07,
  cinq: 46.74,
  allez: 48.12,
  fin: 49.77,
} as const;

/** Texte de la voix off, pour les lecteurs d'écran. */
export const TEXTE_VOIX = `Vous connaissez la méthode. Maintenant, passons au cas pratique : à vous de demander.
Ce qu'on attend de vous dans cet exercice ? Rédiger un prompt, en respectant le format RTCFC. Assez clair pour que l'IA vous comprenne du premier coup.
Quatre cas différents vous seront présentés. À vous de jouer !
Vous allez devoir remplir cinq cases, une par lettre de la méthode : le rôle, la tâche, le contexte, le format et les contraintes. Vous écrivez avec vos mots, ou vous dictez avec le micro. Et si vous bloquez, un coup de pouce vous met sur la piste.
Quand votre demande est prête, vous l'envoyez, et l'IA la corrige. Vous recevez une note, un avis, et un conseil pour chaque lettre. À partir de soixante-quinze sur cent, c'est validé. En dessous, vous améliorez, et vous recommencez.
Comptez cinq minutes par cas. Allez, choisissez votre situation.`;
