/** Crédits de fin : défilent par-dessus l'usine, qui continue de jouer le thème complet. */
const LINES: readonly (readonly [string, string])[] = [
  ["Un jeu de", "ThomRick"],
  ["Conception et game design", "ThomRick"],
  ["Thème musical", "« Veilleuse »"],
  ["Rendu", "PixiJS"],
  ["Moteur sonore", "Tone.js"],
  ["Interprétation", "ton usine"],
];

export class Credits {
  private readonly overlay = document.createElement("div");
  private readonly roll = document.createElement("div");

  constructor(host: HTMLElement) {
    this.overlay.className = "credits";
    this.overlay.hidden = true;
    this.roll.className = "credits-roll";
    this.roll.innerHTML = `
      <p class="credits-kicker">♪ ♫ ♪</p>
      <h2>L'Usine Harmonique</h2>
      <p class="credits-lead">Ton usine joue « Veilleuse », le thème du jeu, de bout en bout.</p>
      ${LINES.map(([role, name]) => `<p class="credits-line"><span>${role}</span><strong>${name}</strong></p>`).join("")}
      <p class="credits-thanks">Merci d'avoir joué !</p>`;
    const close = document.createElement("button");
    close.type = "button";
    close.className = "primary";
    close.textContent = "Continuer d'écouter l'usine";
    close.addEventListener("click", () => this.close());
    this.overlay.append(this.roll, close);
    window.addEventListener("keydown", (e) => {
      if (!this.overlay.hidden && e.key === "Escape") this.close();
    });
    host.append(this.overlay);
  }

  open(): void {
    this.overlay.hidden = false;
    // Relance le défilement à chaque ouverture.
    this.roll.style.animation = "none";
    void this.roll.offsetHeight;
    this.roll.style.animation = "";
  }

  close(): void {
    this.overlay.hidden = true;
  }
}
