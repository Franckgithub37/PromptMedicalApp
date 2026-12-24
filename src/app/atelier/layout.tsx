import type { Metadata } from 'next';
import './atelier.css';
import './introduction.css';

export const metadata: Metadata = {
  title: 'À vous de demander - Atelier RTCFC',
  description: "Quatre situations, un dossier en désordre : rédigez une demande que l'IA comprendra du premier coup.",
};

export default function AtelierLayout({ children }: { children: React.ReactNode }) {
  return <div className="at">{children}</div>;
}
