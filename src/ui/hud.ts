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
  /** Échos exigés parmi les `target` dernières notes (absent : aucun). */
  readonly minEchoes?: number;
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
  /** Compteur d'échos, si l'objectif en exige. */
  readonly echoCount: HTMLSpanElement | null;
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

/** Ajoute une ligne « libellé … compteur » au panneau et renvoie le compteur. */
function addGoalLine(panel: HTMLElement, labelHtml: string): HTMLSpanElement {
  const line = document.createElement("span");
  line.className = "goal";
  const label = document.createElement("span");
  label.innerHTML = labelHtml;
  const count = document.createElement("span");
  count.className = "count";
  line.append(label, count);
  panel.append(line);
  return count;
}

function setCount(count: HTMLSpanElement, value: number, target: number): void {
  const shown = Math.min(value, target);
  count.textContent = `${shown} / ${target}`;
  count.classList.toggle("done", shown >= target);
}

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
      const count = addGoalLine(panel, describeGoal(goal));
      const echoCount = goal.minEchoes ? addGoalLine(panel, "dont échos (copies du Boucleur)") : null;
      this.rows.set(`${goal.x},${goal.y}`, { goal, count, echoCount });
    }

    this.calm = null;
    if (info.stableTicks) {
      const bars = info.stableTicks / TICKS_PER_BAR;
      const duration = Number.isInteger(bars) ? `${bars} mesure${bars > 1 ? "s" : ""}` : `${info.stableTicks} ticks`;
      this.calm = { count: addGoalLine(panel, `${duration} sans accroc`), target: info.stableTicks };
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
      if (event.type === "COLLECT_SUCCESS") this.setProgress(row, event.progress, event.echoes ?? 0);
      else this.setProgress(row, 0, 0);
    }
    this.banner.classList.toggle("visible", this.won);
  }

  reset(): void {
    for (const row of this.rows.values()) this.setProgress(row, 0, 0);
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
    if (this.calm) setCount(this.calm.count, this.calmTicks, this.calm.target);
  }

  private setProgress(row: GoalRow, value: number, echoes: number): void {
    setCount(row.count, value, row.goal.target);
    if (row.echoCount) setCount(row.echoCount, echoes, row.goal.minEchoes ?? 0);
  }
}
