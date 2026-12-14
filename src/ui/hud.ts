import { isDisturbance, type ExpectationKind, type GameEvent } from "../core";

export interface GoalNote {
  readonly name: string;
  readonly color: string;
}

/** Objectif d'un collecteur, tel qu'affiché dans le HUD : une note, un Accord, ou une note parmi plusieurs. */
export interface CollectorGoal {
  readonly x: number;
  readonly y: number;
  readonly kind: ExpectationKind;
  /** La note ne compte que sur les temps forts (`beatPeriod`). */
  readonly onBeat?: boolean;
  readonly notes: readonly GoalNote[];
  readonly target: number;
}

export interface ObjectiveInfo {
  readonly levelName: string;
  readonly hint?: string;
  readonly goals: readonly CollectorGoal[];
  /** Fenêtre de stabilité exigée pour la victoire, en ticks (absent : aucune). */
  readonly stableTicks?: number;
  /** Action du bouton « Niveau suivant » (absent au dernier niveau). */
  readonly onNext?: () => void;
}

interface GoalRow {
  readonly goal: CollectorGoal;
  readonly count: HTMLSpanElement;
  completed: boolean;
}

const TICKS_PER_BAR = 16;

const describeGoal = (goal: CollectorGoal): string => {
  const notes = goal.notes.map((n) => `<span class="note" style="--note:${n.color}">${n.name}</span>`);
  const onBeat = goal.onBeat ? " sur les temps forts" : "";
  switch (goal.kind) {
    case "chord":
      return `${goal.target} × accords ${notes.join("+")}${onBeat} d'affilée`;
    case "set":
      return `${goal.target} notes parmi ${notes.join(", ")}${onBeat} d'affilée`;
    case "note":
      return `${goal.target} × ${notes.join("")}${onBeat} d'affilée`;
  }
};

/**
 * Panneau d'objectifs (une jauge par collecteur, la fenêtre de stabilité éventuelle),
 * bannière de victoire et messages d'erreur. Suit les événements au temps audible :
 * la victoire vient de LEVEL_COMPLETE, décidée par `core`.
 */
export class Hud {
  private readonly rows = new Map<string, GoalRow>();
  private readonly banner = document.createElement("div");
  private readonly status = document.createElement("div");
  private readonly calm: { readonly count: HTMLSpanElement; readonly target: number } | null;
  private calmTicks = 0;
  private won = false;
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
      label.innerHTML = describeGoal(goal);
      const count = document.createElement("span");
      count.className = "count";
      line.append(label, count);
      panel.append(line);
      this.rows.set(`${goal.x},${goal.y}`, { goal, count, completed: false });
    }

    this.calm = info.stableTicks ? { count: document.createElement("span"), target: info.stableTicks } : null;
    if (this.calm) {
      const line = document.createElement("span");
      line.className = "goal";
      const label = document.createElement("span");
      const bars = this.calm.target / TICKS_PER_BAR;
      label.textContent = Number.isInteger(bars) ? `${bars} mesure${bars > 1 ? "s" : ""} sans accroc` : `${this.calm.target} ticks sans accroc`;
      this.calm.count.className = "count";
      line.append(label, this.calm.count);
      panel.append(line);
    }

    if (info.hint) {
      const hint = document.createElement("span");
      hint.className = "hint";
      hint.textContent = info.hint;
      panel.append(hint);
    }

    this.banner.className = "banner";
    const text = document.createElement("span");
    // Dernier niveau : l'usine continue de jouer, sans condition d'échec.
    text.textContent = info.onNext ? `${info.levelName} réussi !` : `${info.levelName} réussi ! Écoute libre…`;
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

  /** Événements d'un tick (appelé une fois par tick, même sans événement). */
  handle(events: readonly GameEvent[]): void {
    this.calmTicks = events.some(isDisturbance) ? 0 : this.calmTicks + 1;
    this.setCalm();
    for (const event of events) {
      if (event.type === "LEVEL_COMPLETE") this.won = true;
      if (event.type !== "COLLECT_SUCCESS" && event.type !== "COLLECT_FAIL") continue;
      const row = this.rows.get(`${event.x},${event.y}`);
      if (!row) continue;
      const value = event.type === "COLLECT_SUCCESS" ? event.progress : 0;
      row.completed = value >= row.goal.target;
      this.setProgress(row, value);
    }
    this.banner.classList.toggle("visible", this.won);
  }

  reset(): void {
    for (const row of this.rows.values()) {
      row.completed = false;
      this.setProgress(row, 0);
    }
    this.calmTicks = 0;
    this.won = false;
    this.setCalm();
    this.banner.classList.remove("visible");
  }

  showError(message: string): void {
    this.status.textContent = message;
    this.status.classList.add("visible");
    window.clearTimeout(this.statusTimer);
    this.statusTimer = window.setTimeout(() => this.status.classList.remove("visible"), 2200);
  }

  private setCalm(): void {
    if (!this.calm) return;
    const value = Math.min(this.calmTicks, this.calm.target);
    this.calm.count.textContent = `${value} / ${this.calm.target}`;
    this.calm.count.classList.toggle("done", value >= this.calm.target);
  }

  private setProgress(row: GoalRow, value: number): void {
    row.count.textContent = `${value} / ${row.goal.target}`;
    row.count.classList.toggle("done", row.completed);
  }
}
