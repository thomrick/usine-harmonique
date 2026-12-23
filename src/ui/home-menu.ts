import { localized, t } from "../i18n";
import { mountLanguageSelect } from "./language";

/** Actions du menu d'accueil, branchées par main.ts sur le lecteur du thème et sur l'usine. */
export interface HomeMenuActions {
  /** Titre du thème, affiché sous le bouton. */
  readonly themeTitle: string;
  listen(): Promise<void>;
  stopListening(): void;
  /** Le navigateur laisse-t-il jouer du son ? */
  audible(): boolean;
  /** Quitte le menu et démarre l'usine. */
  play(): Promise<void>;
}

/**
 * Menu d'accueil, par-dessus le jeu : le thème du jeu joue tant que le menu est affiché, et
 * un seul bouton, « Jouer », entre dans l'usine (le thème s'arrête alors).
 * Si le navigateur attend un geste pour l'audio, une invitation s'affiche et le premier clic ou
 * la première touche sur le menu lance le thème (« Jouer » démarre l'usine, jamais le thème).
 */
export function mountHomeMenu(host: HTMLElement, actions: HomeMenuActions): void {
  const menu = document.createElement("section");
  menu.className = "home listening";
  menu.innerHTML = `
    <div class="home-card">
      <p class="home-kicker">♪ ♫ ♪</p>
      <h2>L'Usine Harmonique</h2>
      <p class="home-tagline"></p>
      <div class="home-actions">
        <button class="play primary" type="button"></button>
      </div>
      <p class="home-track"></p>
      <p class="home-unlock"></p>
      <div class="home-eq" aria-hidden="true">${"<span></span>".repeat(12)}</div>
    </div>`;
  host.append(menu);

  const card = menu.querySelector<HTMLElement>(".home-card");
  const play = menu.querySelector<HTMLButtonElement>(".play");
  if (!card || !play) throw new Error("Menu d'accueil incomplet");
  mountLanguageSelect(card);
  const write = (selector: string, text: string): void => {
    const el = menu.querySelector(selector);
    if (el) el.textContent = text;
  };
  const stopTranslating = localized(() => {
    write(".home-tagline", t().description);
    write(".play", t().home.play);
    write(".home-track", t().home.track(actions.themeTitle));
    write(".home-unlock", t().home.unlock);
  });

  const listen = (): void => {
    actions.listen().catch((error: unknown) => console.error("Impossible de jouer le thème", error));
  };
  // Audio retenu par le navigateur : le premier geste sur le menu (hors « Jouer ») lance le thème.
  const unlock = (event: Event): void => {
    if (actions.audible() || (event.target instanceof Node && play.contains(event.target))) return;
    listen();
  };
  const refreshUnlock = (): void => {
    if (!menu.isConnected) return;
    menu.classList.toggle("locked", !actions.audible());
    window.setTimeout(refreshUnlock, 250);
  };
  menu.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
  listen();
  refreshUnlock();

  play.addEventListener("click", () => {
    actions.stopListening();
    window.removeEventListener("keydown", unlock);
    stopTranslating();
    menu.remove();
    actions.play().catch((error: unknown) => console.error("Impossible de démarrer l'usine", error));
  });
}
