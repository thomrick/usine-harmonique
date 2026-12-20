/** Actions du menu d'accueil, branchées par main.ts sur le lecteur du thème et sur l'usine. */
export interface HomeMenuActions {
  /** Titre du thème, affiché sous le bouton d'écoute. */
  readonly themeTitle: string;
  listen(): Promise<void>;
  stopListening(): void;
  /** Quitte le menu et démarre l'usine. */
  play(): Promise<void>;
}

/**
 * Menu d'accueil, par-dessus le jeu : écouter le thème du jeu, puis entrer dans l'usine.
 * Le navigateur n'autorise l'audio qu'après un geste : chaque bouton en est un.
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
      <div class="home-eq" aria-hidden="true">${"<span></span>".repeat(12)}</div>
    </div>`;
  host.append(menu);

  const listen = menu.querySelector<HTMLButtonElement>(".listen");
  const play = menu.querySelector<HTMLButtonElement>(".play");
  if (!listen || !play) throw new Error("Menu d'accueil incomplet");
  let listening = false;

  const setListening = (value: boolean): void => {
    listening = value;
    listen.textContent = value ? "■ Arrêter le thème" : "▶ Écouter le thème";
    menu.classList.toggle("listening", value);
  };

  listen.addEventListener("click", () => {
    if (listening) {
      actions.stopListening();
      setListening(false);
      return;
    }
    setListening(true);
    actions.listen().catch((error: unknown) => {
      setListening(false);
      console.error("Impossible de jouer le thème", error);
    });
  });

  play.addEventListener("click", () => {
    if (listening) actions.stopListening();
    menu.remove();
    actions.play().catch((error: unknown) => console.error("Impossible de démarrer l'usine", error));
  });
}
