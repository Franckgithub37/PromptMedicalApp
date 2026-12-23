/** Espaces insécables de la typographie française : la ponctuation double ne passe jamais seule à la ligne. */
export const nb = (t: string) =>
  t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (h|%)(?![a-zà-ÿ])/g, '$1\u00a0$2').replace(/\b(h) (\d)/g, '$1\u00a0$2');
