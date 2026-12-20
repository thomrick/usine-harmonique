/**
 * Démarrage de l'usine. Le navigateur exige un geste de l'utilisateur pour lancer l'audio,
 * donc l'horloge maître : un bouton « Lancer l'usine » (ou Espace, ou un premier clic sur
 * la carte) la démarre une fois pour toutes. Il n'y a ni pause ni arrêt.
 */
export class StartControl {
  private readonly button = document.createElement("button");
  private state: "idle" | "starting" | "running" = "idle";

  constructor(
    host: HTMLElement,
    bpm: number,
    private readonly onStart: () => Promise<void>,
  ) {
    this.button.className = "play";
    this.button.textContent = "▶ Lancer l'usine";
    this.button.addEventListener("click", () => {
      this.button.blur();
      this.start();
    });
    const label = document.createElement("span");
    label.className = "bpm";
    label.textContent = `${bpm} BPM`;
    window.addEventListener("keydown", (e) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      this.start();
    });
    host.append(this.button, label);
  }

  /** Démarre l'usine si elle ne tourne pas encore ; sans effet ensuite. */
  start(): void {
    if (this.state !== "idle") return;
    this.state = "starting";
    this.onStart().then(
      () => {
        this.state = "running";
        this.button.textContent = "● L'usine tourne";
        this.button.disabled = true;
      },
      (error: unknown) => {
        this.state = "idle";
        console.error("Impossible de démarrer l'audio", error);
      },
    );
  }
}
