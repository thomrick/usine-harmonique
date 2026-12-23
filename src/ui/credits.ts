import { t } from "../i18n";

const lines = (): readonly (readonly [string, string])[] => {
  const { credits } = t();
  return [
    [credits.by, "ThomRick"],
    [credits.design, "ThomRick"],
    [credits.theme, credits.themeTitle],
    [credits.rendering, "PixiJS"],
    [credits.sound, "Tone.js"],
    [credits.performance, credits.yourFactory],
  ];
};

/** Crédits de fin : défilent par-dessus l'usine, qui continue de jouer le thème complet. */

export class Credits {
  private readonly overlay = document.createElement("div");
  private readonly roll = document.createElement("div");
  private readonly closeButton = document.createElement("button");

  constructor(host: HTMLElement) {
    this.overlay.className = "credits";
    this.overlay.hidden = true;
    this.roll.className = "credits-roll";
    this.closeButton.type = "button";
    this.closeButton.className = "primary";
    this.closeButton.addEventListener("click", () => this.close());
    this.overlay.append(this.roll, this.closeButton);
    window.addEventListener("keydown", (e) => {
      if (!this.overlay.hidden && e.key === "Escape") this.close();
    });
    host.append(this.overlay);
  }

  open(): void {
    this.roll.innerHTML = `
      <p class="credits-kicker">♪ ♫ ♪</p>
      <h2>L'Usine Harmonique</h2>
      <p class="credits-lead">${t().credits.lead}</p>
      ${lines().map(([role, name]) => `<p class="credits-line"><span>${role}</span><strong>${name}</strong></p>`).join("")}
      <p class="credits-thanks">${t().credits.thanks}</p>`;
    this.closeButton.textContent = t().credits.close;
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
