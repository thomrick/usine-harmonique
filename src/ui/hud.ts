import type { GameEvent } from "../core";

export interface ObjectiveInfo {
  readonly levelName: string;
  readonly noteName: string;
  readonly color: string;
  readonly target: number;
}

/** Panneau d'objectif (jauge du collecteur, victoire) et messages d'erreur. */
export class Hud {
  private readonly progress = document.createElement("span");
  private readonly banner = document.createElement("div");
  private readonly status = document.createElement("div");
  private statusTimer: number | undefined;

  constructor(host: HTMLElement, private readonly info: ObjectiveInfo) {
    const panel = document.createElement("div");
    panel.className = "objective";
    const title = document.createElement("strong");
    title.textContent = info.levelName;
    const goal = document.createElement("span");
    goal.innerHTML = `Objectif : ${info.target} × <span class="note" style="--note:${info.color}">${info.noteName}</span> d'affilée`;
    panel.append(title, goal, this.progress);
    this.banner.className = "banner";
    this.banner.textContent = `${info.levelName} réussi !`;
    this.status.className = "status";
    host.append(panel, this.banner, this.status);
    this.reset();
  }

  handle(events: readonly GameEvent[]): void {
    for (const event of events) {
      if (event.type === "COLLECT_SUCCESS") {
        this.setProgress(event.progress);
        if (event.progress >= event.target) this.banner.classList.add("visible");
      } else if (event.type === "COLLECT_FAIL") {
        this.setProgress(0);
      }
    }
  }

  reset(): void {
    this.setProgress(0);
    this.banner.classList.remove("visible");
  }

  showError(message: string): void {
    this.status.textContent = message;
    this.status.classList.add("visible");
    window.clearTimeout(this.statusTimer);
    this.statusTimer = window.setTimeout(() => this.status.classList.remove("visible"), 2200);
  }

  private setProgress(value: number): void {
    this.progress.textContent = `Jauge : ${value} / ${this.info.target}`;
  }
}
