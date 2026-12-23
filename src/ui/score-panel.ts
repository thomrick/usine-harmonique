import type { GameEvent } from "../core";
import { t } from "../i18n";

/** Une case de la partition affichée : couleur de la note (null : silence) et son nom. */
export interface ScoreCell {
  readonly color: string;
  readonly label: string;
}

/** Une voix de la partition affichée. */
export interface ScoreRow {
  readonly glyph: string;
  readonly name: string;
  readonly cells: readonly (ScoreCell | null)[];
}

/**
 * Partition du niveau en cours, au-dessus de la carte : une ligne par voix, une case par double-croche
 * de la boucle, la tête de lecture du bloc central, et un liseré rouge sous chaque case mal jouée.
 */
export class ScorePanel {
  private readonly panel = document.createElement("section");
  private readonly rows = document.createElement("div");
  private readonly misses = document.createElement("div");
  private readonly head = document.createElement("div");
  private length = 16;

  constructor(host: HTMLElement) {
    this.panel.className = "score";
    this.rows.className = "score-rows";
    this.misses.className = "score-row score-misses";
    this.head.className = "score-head";
    const body = document.createElement("div");
    body.className = "score-body";
    body.append(this.rows, this.misses, this.head);
    this.panel.append(body);
    host.append(this.panel);
  }

  /** Affiche une partition (null : pas de partition, le panneau se cache). */
  show(rows: readonly ScoreRow[] | null): void {
    this.panel.classList.toggle("visible", rows !== null);
    if (!rows) return;
    this.length = rows[0]?.cells.length ?? 16;
    this.panel.style.setProperty("--steps", String(this.length));
    this.rows.replaceChildren(
      ...rows.map((row) => {
        const line = document.createElement("div");
        line.className = "score-row";
        const label = document.createElement("span");
        label.className = "score-label";
        label.innerHTML = `${row.glyph} ${row.name}`;
        line.append(label, ...row.cells.map((cell, i) => this.cell(cell, i)));
        return line;
      }),
    );
    const spacer = document.createElement("span");
    spacer.className = "score-label";
    spacer.textContent = t().hud.misses;
    this.misses.replaceChildren(spacer, ...Array.from({ length: this.length }, (_, i) => this.cell(null, i)));
  }

  /** Tête de lecture sur le tick `tick` et notes manquées (au temps audible). */
  handle(tick: number, events: readonly GameEvent[]): void {
    const step = tick % this.length;
    this.head.style.left = `calc(var(--label) + (100% - var(--label)) * ${step} / ${this.length})`;
    const miss = this.misses.children[step + 1];
    if (!miss) return;
    const missed = events.some((e) => e.type === "SCORE_MISS");
    miss.classList.toggle("missed", missed);
  }

  private cell(cell: ScoreCell | null, i: number): HTMLElement {
    const el = document.createElement("span");
    el.className = `score-cell${i % 4 === 0 ? " beat" : ""}${i % 16 === 0 ? " bar" : ""}`;
    if (cell) {
      el.classList.add("note");
      el.style.background = cell.color;
      el.title = cell.label;
    }
    return el;
  }
}
