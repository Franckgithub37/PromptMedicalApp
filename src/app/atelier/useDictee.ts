'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Champ as ChampRtcfc } from '@/lib/atelier/cas';

/* Reconnaissance vocale du navigateur : absente des types TypeScript standard. */
type Reconnaissance = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
const creerReconnaissance = (): Reconnaissance | null => {
  const w = window as unknown as Record<string, (new () => Reconnaissance) | undefined>;
  const C = w.SpeechRecognition || w.webkitSpeechRecognition;
  return C ? new C() : null;
};

/** Une case de la méthode, ou la zone unique du mode intermédiaire. */
export type Champ = ChampRtcfc | 'libre';

const MICRO_REFUSE = "Le micro n'est pas autorisé. Acceptez-le dans votre navigateur, ou écrivez votre réponse.";

export function useDictee(ajouter: (champ: Champ, texte: string) => void) {
  const [ecoute, setEcoute] = useState<Champ | null>(null);
  const [transcrit, setTranscrit] = useState<Champ | null>(null);
  const [erreur, setErreur] = useState<{ champ: Champ; texte: string } | null>(null);
  const serveur = useRef(true);
  const arret = useRef<(() => void) | null>(null);
  const annule = useRef(false);

  useEffect(() => {
    annule.current = false;
    fetch('/api/atelier/evaluate')
      .then((r) => r.json())
      .then((e) => { serveur.current = Boolean(e.dictee); })
      .catch(() => {});
    return () => { annule.current = true; arret.current?.(); };
  }, []);

  const viaNavigateur = useCallback((champ: Champ) => {
    const r = creerReconnaissance();
    if (!r) {
      setErreur({ champ, texte: "La dictée n'est pas disponible ici. Écrivez votre réponse, ou utilisez le micro de votre clavier." });
      return;
    }
    r.lang = 'fr-FR';
    r.continuous = true;
    r.interimResults = false;
    let texte = '';
    r.onresult = (e) => { texte = Array.from(e.results).map((x) => x[0].transcript.trim()).join(' '); };
    r.onerror = (e) => {
      if (e.error === 'not-allowed') setErreur({ champ, texte: MICRO_REFUSE });
      else if (e.error !== 'aborted' && e.error !== 'no-speech') setErreur({ champ, texte: 'La dictée a été interrompue. Réessayez, ou écrivez votre réponse.' });
    };
    r.onend = () => {
      arret.current = null;
      setEcoute(null);
      if (texte && !annule.current) ajouter(champ, texte);
    };
    arret.current = () => r.stop();
    r.start();
    setEcoute(champ);
  }, [ajouter]);

  const viaServeur = useCallback(async (champ: Champ) => {
    let flux: MediaStream;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setErreur({ champ, texte: MICRO_REFUSE });
      return;
    }
    const enreg = new MediaRecorder(flux);
    const morceaux: Blob[] = [];
    enreg.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data); };
    enreg.onstop = async () => {
      flux.getTracks().forEach((t) => t.stop());
      arret.current = null;
      if (annule.current) return;
      setEcoute(null);
      setTranscrit(champ);
      try {
        const type = enreg.mimeType || 'audio/webm';
        const f = new FormData();
        f.append('audio', new File(morceaux, type.includes('mp4') ? 'dictee.mp4' : 'dictee.webm', { type }));
        const rep = await fetch('/api/stt', { method: 'POST', body: f });
        if (!rep.ok) throw new Error(String(rep.status));
        const { text } = await rep.json();
        if (text) ajouter(champ, text);
        else setErreur({ champ, texte: "Je n'ai rien entendu. Rapprochez-vous du micro et réessayez." });
      } catch {
        serveur.current = false;
        setErreur({ champ, texte: "La dictée n'a pas répondu. Appuyez de nouveau sur le micro, je passe par celle de votre navigateur." });
      } finally {
        setTranscrit(null);
      }
    };
    arret.current = () => enreg.stop();
    enreg.start();
    setEcoute(champ);
  }, [ajouter]);

  const basculer = useCallback((champ: Champ) => {
    setErreur(null);
    if (arret.current) { arret.current(); return; }
    if (serveur.current && typeof MediaRecorder !== 'undefined' && navigator.mediaDevices) void viaServeur(champ);
    else viaNavigateur(champ);
  }, [viaNavigateur, viaServeur]);

  return { ecoute, transcrit, erreur, basculer };
}
