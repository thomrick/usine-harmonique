import type { GameEvent } from "../core";

export interface GoalNote {
  readonly name: string;
  readonly color: string;
}

/** Objectif d'un collecteur, tel qu'affiché dans le HUD : une note, ou un Accord (plusieurs). */
export interface CollectorGoal {
  readonly x: number;
  readonly y: number;
  readonly notes: readonly GoalNote[];
  readonly target: number;
}

export interface ObjectiveInfo {
  readonly levelName: string;
  readonly hint?: string;
  readonly goals: readonly CollectorGoal[];
  /** Action du bouton « Niveau suivant » (absent au dernier niveau). */
  readonly onNext?: () => void;
}

interface GoalRow {
  readonly goal: CollectorGoal;
  readonly count: HTMLSpanElement;
  completed: boolean;
}

/**
 * Panneau d'objectifs (une jauge par collecteur), bannière de victoire et messages d'erreur.
 * Suit les événements au temps audible ; une jauge pleine reste acquise, comme dans `core`.
 */
export class Hud {
  private readonly rows = new Map<string, GoalRow>();
  private readonly banner = document.createElement("div");
  private readonly status = document.createElement("div");
  private statusTimer: number | undefined;

  constructor(host: HTMLElement, info: ObjectiveInfo) {
    const panel = document.createElement("div");
    panel.className = "objective";
    const title = document.createElement("strong");
    title.textContent = info.levelName;
    panel.append(title);
    for (const goal of info.goals) {
      const line = document.createElement("span");
      line.className = "goal";
      const label = document.createElement("span");
      const notes = goal.notes.map((n) => `<span class="note" style="--note:${n.color}">${n.name}</span>`).join("+");
      const what = goal.notes.length > 1 ? `accords ${notes}` : notes;
      label.innerHTML = `${goal.target} × ${what} d'affilée`;
      const count = document.createElement("span");
      count.className = "count";
      line.append(label, count);
      panel.append(line);
      this.rows.set(`${goal.x},${goal.y}`, { goal, count, completed: false });
    }

    if (info.hint) {
      const hint = document.createElement("span");
      hint.className = "hint";
      hint.textContent = info.hint;
      panel.append(hint);
    }

    this.banner.className = "banner";
    const text = document.createElement("span");
    text.textContent = `${info.levelName} réussi !`;
    this.banner.append(text);
    const { onNext } = info;
    if (onNext) {
      const next = document.createElement("button");
      next.textContent = "Niveau suivant →";
      next.addEventListener("click", () => onNext());
      this.banner.append(next);
    }
    this.status.className = "status";
    host.append(panel, this.banner, this.status);
    this.reset();
  }

  handle(events: readonly GameEvent[]): void {
    for (const event of events) {
      if (event.type !== "COLLECT_SUCCESS" && event.type !== "COLLECT_FAIL") continue;
      const row = this.rows.get(`${event.x},${event.y}`);
      if (!row) continue;
      const value = event.type === "COLLECT_SUCCESS" ? event.progress : 0;
      if (value >= row.goal.target) row.completed = true;
      this.setProgress(row, value);
    }
    const won = this.rows.size > 0 && [...this.rows.values()].every((row) => row.completed);
    this.banner.classList.toggle("visible", won);
  }

  reset(): void {
    for (const row of this.rows.values()) {
      row.completed = false;
      this.setProgress(row, 0);
    }
    this.banner.classList.remove("visible");
  }

  showError(message: string): void {
    this.status.textContent = message;
    this.status.classList.add("visible");
    window.clearTimeout(this.statusTimer);
    this.statusTimer = window.setTimeout(() => this.status.classList.remove("visible"), 2200);
  }

  private setProgress(row: GoalRow, value: number): void {
    row.count.textContent = `${value} / ${row.goal.target}`;
    row.count.classList.toggle("done", row.completed);
  }
}
