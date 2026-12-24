import { isPitched, shapeNote, type Failure, type Resource, type ScaleDefinition } from "../core";
import { en } from "./en";
import { fr, type LevelText, type Messages } from "./fr";
import { DEFAULT_LOCALE, type Locale } from "./locale";

export * from "./locale";
export type { LevelText, Messages };

const CATALOGS: Readonly<Record<Locale, Messages>> = { fr, en };

let current: Locale = DEFAULT_LOCALE;
const listeners = new Set<() => void>();

export const currentLocale = (): Locale => current;

/** Textes de la langue courante (ou de `locale`). À relire à chaque affichage : la langue peut changer en jeu. */
export const t = (locale: Locale = current): Messages => CATALOGS[locale];

/** Change la langue ; tout ce qui est affiché se met à jour sans recharger la page. */
export function setLocale(locale: Locale): void {
  if (locale === current) return;
  current = locale;
  for (const listener of listeners) listener();
}

/** Appelle `listener` à chaque changement de langue ; renvoie de quoi se désabonner. */
export function onLocaleChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Écrit des textes maintenant, puis à chaque changement de langue. */
export function localized(write: () => void): () => void {
  write();
  return onLocaleChange(write);
}

/** Nom et consigne d'un niveau ; un niveau sans texte (carte de test) porte son identifiant. */
export const levelText = (id: string): LevelText => t().levels[id] ?? { name: id, hint: "" };

/** Texte d'une action refusée. */
export const failText = ({ reason, params }: Failure): string => t().errors[reason](params ?? {});

/** Nom d'une note (« Mi », « Do grave » ; « E », « low C »), de l'instrument pour une percussion, ou « Mesures ». */
export function noteText(shape: Resource, index: number | null, scale: ScaleDefinition): string {
  const messages = t();
  if (shape === "bar") return messages.barDeposit;
  const pitch = index === null || !isPitched(shape) ? null : shapeNote(shape, index, scale);
  if (index === null || pitch === null) return messages.voices[shape];
  const letter = pitch.replace(/-?\d+$/, "");
  const name = messages.pitches[letter] ?? letter;
  const octave = Math.floor(index / scale.intervals.length);
  return octave < 0 ? messages.lowNote(name) : octave > 0 ? messages.highNote(name) : name;
}
