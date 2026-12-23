/** Langues du jeu, et leur nom dans leur propre langue (sélecteur). Ajouter une langue : ici et dans `index.ts`. */
export const LOCALE_NAMES = { fr: "Français", en: "English" } as const;

export type Locale = keyof typeof LOCALE_NAMES;

export const LOCALES = Object.keys(LOCALE_NAMES) as readonly Locale[];

/** Langue des joueurs dont aucune langue n'est traduite. */
export const DEFAULT_LOCALE: Locale = "en";

export const isLocale = (value: unknown): value is Locale => LOCALES.some((locale) => locale === value);

/**
 * Langue de départ : celle choisie par le joueur (`stored`), sinon la première langue traduite parmi
 * celles du navigateur, par ordre de préférence (« fr-CA » donne « fr »), sinon l'anglais.
 */
export function detectLocale(stored: unknown, preferred: readonly string[]): Locale {
  if (isLocale(stored)) return stored;
  for (const tag of preferred) {
    const language = tag.toLowerCase().split(/[-_]/)[0];
    if (isLocale(language)) return language;
  }
  return DEFAULT_LOCALE;
}
