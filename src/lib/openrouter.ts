/* Un seul compte pour tout : OPENROUTER_API_KEY sert à la notation, aux conseils et à la dictée.
   Les modèles se changent dans Vercel (ATELIER_MODEL, DICTEE_MODEL), sans toucher au code. */

const API = 'https://openrouter.ai/api/v1';

export const openRouterPret = () => Boolean(process.env.OPENROUTER_API_KEY);

async function appeler(chemin: string, corps: object, delai: number) {
  const r = await fetch(`${API}${chemin}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` },
    signal: AbortSignal.timeout(delai),
    body: JSON.stringify(corps),
  });
  if (!r.ok) throw new Error(`OpenRouter ${r.status} : ${(await r.text()).slice(0, 300)}`);
  return r.json();
}

/** Interroge le modèle de texte et renvoie l'objet JSON de sa réponse. */
export async function demanderJson(o: { systeme: string; message: string; temperature: number; longueur: number; delai: number }) {
  const r = await appeler('/chat/completions', {
    model: process.env.ATELIER_MODEL || 'deepseek/deepseek-v4.1-flash',
    temperature: o.temperature,
    max_tokens: o.longueur,
    response_format: { type: 'json_object' },
    reasoning: { effort: 'none' }, // sans réflexion préalable : réponse plus rapide et moins chère
    provider: { data_collection: 'deny' }, // seulement des hébergeurs qui ne conservent pas les textes
    messages: [{ role: 'system', content: o.systeme }, { role: 'user', content: o.message }],
  }, o.delai);
  const texte: string = r?.choices?.[0]?.message?.content ?? '';
  const debut = texte.indexOf('{');
  const fin = texte.lastIndexOf('}');
  if (debut < 0 || fin < debut) throw new Error('OpenRouter : réponse sans JSON');
  return JSON.parse(texte.slice(debut, fin + 1));
}

const FORMATS: [RegExp, string][] = [[/webm/, 'webm'], [/mp4|m4a/, 'm4a'], [/ogg/, 'ogg'], [/wav/, 'wav'], [/mpeg|mp3/, 'mp3'], [/aac/, 'aac']];

/** Whisper invente parfois un générique de sous-titres quand personne ne parle. */
const SILENCE = /sous-titr(es|age)[^.]*(amara(\.org)?|soustitreur(\.com)?|radio-canada|st'? ?501)\.?/gi;

export async function transcrire(audio: File): Promise<string> {
  const format = FORMATS.find(([motif]) => motif.test(audio.type || audio.name))?.[1] ?? 'webm';
  const r = await appeler('/audio/transcriptions', {
    model: process.env.DICTEE_MODEL || 'openai/whisper-large-v3-turbo',
    input_audio: { data: Buffer.from(await audio.arrayBuffer()).toString('base64'), format },
    language: 'fr',
  }, 30000);
  return typeof r?.text === 'string' ? r.text.replace(SILENCE, '').trim() : '';
}
