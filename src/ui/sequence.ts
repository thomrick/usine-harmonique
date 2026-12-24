import { BAR_TICKS, isBar, SLOT_TICKS, type GameEvent, type Shape } from "../core";

/** Case du séquenceur : une Note de la Mesure en cours, ou une Note seule, reçue hors Mesure. */
export type SequenceCell = "bar" | "loose" | null;

/**
 * Ce que joue le Récepteur, sur une boucle d'une mesure : une ligne par voix entendue, une case par
 * double-croche. Une Mesure s'écrit en entier dès son début et cale la tête sur la première case ; une
 * Note seule s'écrit sous la tête et reste jusqu'au passage suivant.
 */
export class Sequence {
  /** Position de la tête de lecture. */
  step = -1;
  /** Notes seules qui cassent la série demandée, par case. */
  readonly breaks: boolean[] = Array.from({ length: BAR_TICKS }, () => false);
  private readonly rows = new Map<Shape, SequenceCell[]>();

  /** Voix affichées, dans l'ordre où elles ont été entendues. */
  get voices(): readonly Shape[] {
    return [...this.rows.keys()];
  }

  cells(shape: Shape): SequenceCell[] {
    let row = this.rows.get(shape);
    if (!row) this.rows.set(shape, (row = Array.from({ length: BAR_TICKS }, () => null)));
    return row;
  }

  /** Événements d'un tick. */
  advance(events: readonly GameEvent[]): void {
    this.step = (this.step + 1) % BAR_TICKS;
    for (const event of events) {
      if (event.type === "BAR_END") this.clearBar();
      if (event.type !== "BAR_START") continue;
      this.clearBar();
      this.step = 0;
      event.token.slots.forEach((note, i) => {
        if (note) this.cells(note.shape)[i * SLOT_TICKS] = "bar";
      });
    }
    for (const row of this.rows.values()) if (row[this.step] === "loose") row[this.step] = null;
    this.breaks[this.step] = false;
    for (const event of events) {
      if (event.type === "SERIES_BREAK") this.breaks[this.step] = true;
      if (event.type !== "COLLECT" || isBar(event.token)) continue;
      const row = this.cells(event.token.shape);
      row[this.step] ??= "loose";
    }
  }

  private clearBar(): void {
    for (const row of this.rows.values()) row.forEach((cell, i) => cell === "bar" && (row[i] = null));
  }
}
