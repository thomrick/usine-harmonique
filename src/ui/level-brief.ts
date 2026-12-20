import type { LevelGoal } from "./hud";

/**
 * Indications d'un niveau, en fenêtre par-dessus le jeu : affichées au début de chaque niveau et
 * rouvertes par le bouton « Indications » du HUD. L'usine continue de tourner pendant la lecture.
 */
export class LevelBrief {
  private readonly overlay = document.createElement("div");
  private readonly title = document.createElement("h2");
  private readonly goal = document.createElement("p");
  private readonly hint = document.createElement("p");
  private readonly credits = document.createElement("button");

  /** `onCredits` : revoir les crédits, proposé une fois tous les niveaux terminés. */
  constructor(host: HTMLElement, onCredits: () => void) {
    this.overlay.className = "brief";
    this.overlay.hidden = true;
    const card = document.createElement("div");
    card.className = "brief-card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    this.goal.className = "brief-goal";
    this.hint.className = "brief-hint";
    const go = document.createElement("button");
    go.type = "button";
    go.className = "primary";
    go.textContent = "C'est parti !";
    go.addEventListener("click", () => this.close());
    this.credits.type = "button";
    this.credits.textContent = "Crédits";
    this.credits.addEventListener("click", () => {
      this.close();
      onCredits();
    });
    const actions = document.createElement("div");
    actions.className = "brief-actions";
    actions.append(this.credits, go);
    card.append(this.title, this.goal, this.hint, actions);
    this.overlay.append(card);
    // Toucher à côté de la fenêtre la ferme aussi.
    this.overlay.addEventListener("click", (e) => e.target === this.overlay && this.close());
    window.addEventListener("keydown", (e) => {
      if (!this.overlay.hidden && (e.key === "Escape" || e.key === "Enter")) this.close();
    });
    host.append(this.overlay);
  }

  /** Ouvre les indications du niveau (null : tous les niveaux sont terminés). */
  open(level: LevelGoal | null): void {
    this.title.textContent = level ? level.label : "Tous les niveaux sont terminés";
    this.goal.innerHTML = level
      ? `Fais jouer ${level.shapeHtml} exactement comme la partition, ${level.target} mesures de suite.`
      : "Ton usine joue « Veilleuse », le thème du jeu. Bravo !";
    this.hint.textContent = level?.hint ?? "Écoute libre : l'usine continue de jouer.";
    this.credits.hidden = level !== null;
    this.overlay.hidden = false;
  }

  close(): void {
    this.overlay.hidden = true;
  }
}
