import { currentLocale, detectLocale, isLocale, LOCALE_NAMES, LOCALES, localized, setLocale, t } from "../i18n";

const KEY = "usine-harmonique:locale";

/** Langue choisie par le joueur, ou null (jamais choisie, ou stockage indisponible). */
function storedLocale(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch (error: unknown) {
    console.warn("Langue enregistrée illisible", error);
    return null;
  }
}

/** Le joueur choisit sa langue : elle l'emporte désormais sur celle du navigateur. */
function chooseLocale(value: string): void {
  if (!isLocale(value)) return;
  setLocale(value);
  try {
    window.localStorage.setItem(KEY, value);
  } catch (error: unknown) {
    console.warn("Impossible d'enregistrer la langue", error);
  }
}

/** Langue de départ (choix du joueur, sinon navigateur) et textes de la page elle-même. À appeler avant tout affichage. */
export function initLanguage(): void {
  setLocale(detectLocale(storedLocale(), navigator.languages));
  localized(() => {
    document.documentElement.lang = currentLocale();
    document.querySelector('meta[name="description"]')?.setAttribute("content", t().description);
    const rotate = document.getElementById("rotate-text");
    if (rotate) rotate.textContent = t().rotateDevice;
  });
}

/** Sélecteur de langue ; `compact` : codes (« FR ») au lieu des noms. Tous les sélecteurs restent accordés. */
export function mountLanguageSelect(host: HTMLElement, compact = false): void {
  const select = document.createElement("select");
  select.className = "language";
  for (const locale of LOCALES) select.add(new Option(compact ? locale.toUpperCase() : LOCALE_NAMES[locale], locale));
  select.addEventListener("change", () => {
    // Rend le clavier au jeu : une liste active capterait ses raccourcis.
    select.blur();
    chooseLocale(select.value);
  });
  // Les touches tapées dans la liste ne sont pas des raccourcis du jeu.
  select.addEventListener("keydown", (e) => e.stopPropagation());
  localized(() => {
    select.value = currentLocale();
    select.title = t().language;
    select.setAttribute("aria-label", t().language);
  });
  host.append(select);
}
