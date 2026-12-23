import { t } from "../i18n";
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
  private readonly go = document.createElement("button");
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
    this.go.type = "button";
    this.go.className = "primary";
    this.go.addEventListener("click", () => this.close());
    this.credits.type = "button";
    this.credits.addEventListener("click", () => {
      this.close();
      onCredits();
    });
    const actions = document.createElement("div");
    actions.className = "brief-actions";
    actions.append(this.credits, this.go);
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
    const { hud, brief } = t();
    this.go.textContent = brief.go;
    this.credits.textContent = brief.credits;
    this.title.textContent = level ? level.label : hud.allDone;
    this.goal.innerHTML = level
      ? brief.goal(level.shapeHtml, level.target)
      : hud.themePlaying;
    this.hint.textContent = level ? level.hint : brief.freePlay;
    this.credits.hidden = level !== null;
    this.overlay.hidden = false;
  }

  close(): void {
    this.overlay.hidden = true;
  }
}
