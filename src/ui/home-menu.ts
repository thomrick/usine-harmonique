/** Actions du menu d'accueil, branchées par main.ts sur le lecteur du thème et sur l'usine. */
export interface HomeMenuActions {
  /** Titre du thème, affiché sous le bouton d'écoute. */
  readonly themeTitle: string;
  listen(): Promise<void>;
  stopListening(): void;
  /** Le navigateur laisse-t-il jouer du son ? */
  audible(): boolean;
  /** Quitte le menu et démarre l'usine. */
  play(): Promise<void>;
}

/**
 * Menu d'accueil, par-dessus le jeu : écouter le thème du jeu, puis entrer dans l'usine.
 * Le thème démarre dès l'arrivée ; si le navigateur attend un geste pour l'audio, le premier clic ou
 * la première touche sur le menu le lance (« Jouer » démarre l'usine, jamais le thème).
 */
export function mountHomeMenu(host: HTMLElement, actions: HomeMenuActions): void {
  const menu = document.createElement("section");
  menu.className = "home";
  menu.innerHTML = `
    <div class="home-card">
      <p class="home-kicker">♪ ♫ ♪</p>
      <h2>L'Usine Harmonique</h2>
      <p class="home-tagline">Construis une usine qui rejoue la musique du jeu.</p>
      <div class="home-actions">
        <button class="listen" type="button">▶ Écouter le thème</button>
        <button class="play primary" type="button">Jouer</button>
      </div>
      <p class="home-track">Thème : « ${actions.themeTitle} »</p>
      <p class="home-unlock">♪ Clique n'importe où pour entendre la musique</p>
      <div class="home-eq" aria-hidden="true">${"<span></span>".repeat(12)}</div>
    </div>`;
  host.append(menu);

  const listen = menu.querySelector<HTMLButtonElement>(".listen");
  const play = menu.querySelector<HTMLButtonElement>(".play");
  if (!listen || !play) throw new Error("Menu d'accueil incomplet");
  let listening = false;

  /** Bouton d'écoute : « Arrêter » seulement quand la musique s'entend vraiment. */
  const refreshButton = (): void => {
    listen.textContent = listening && actions.audible() ? "■ Arrêter le thème" : "▶ Écouter le thème";
  };
  const setListening = (value: boolean): void => {
    listening = value;
    refreshButton();
    menu.classList.toggle("listening", value);
  };

  const startListening = (): void => {
    setListening(true);
    actions.listen().catch((error: unknown) => {
      setListening(false);
      console.error("Impossible de jouer le thème", error);
    });
  };

  // Le thème démarre dès l'arrivée sur la page. Si le navigateur retient l'audio jusqu'au premier geste,
  // une invitation s'affiche, et le premier clic ou la première touche (hors « Jouer ») lance la musique.
  const unlock = (event: Event): void => {
    if (!listening || actions.audible() || (event.target instanceof Node && play.contains(event.target))) return;
    startListening();
  };
  const refreshUnlock = (): void => {
    if (!menu.isConnected) return;
    menu.classList.toggle("locked", listening && !actions.audible());
    refreshButton();
    window.setTimeout(refreshUnlock, 250);
  };
  menu.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
  startListening();
  refreshUnlock();

  listen.addEventListener("click", () => {
    if (listening && actions.audible()) {
      actions.stopListening();
      setListening(false);
    } else if (!listening) {
      startListening();
    }
  });

  play.addEventListener("click", () => {
    actions.stopListening();
    window.removeEventListener("keydown", unlock);
    menu.remove();
    actions.play().catch((error: unknown) => console.error("Impossible de démarrer l'usine", error));
  });
}
