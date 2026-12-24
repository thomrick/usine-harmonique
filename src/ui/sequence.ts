import { BAR_TICKS, isSheet, sheetBars, SLOT_TICKS, type GameEvent, type Shape } from "../core";

/** Case du séquenceur : une Note de la Mesure ou de la Portée en cours, ou une Note seule, reçue hors Mesure. */
export type SequenceCell = "bar" | "loose" | null;

/**
 * Ce que joue le Récepteur, sur une boucle d'une mesure : une ligne par voix entendue, une case par
 * double-croche. Une Mesure s'écrit en entier dès son début et cale la tête sur la première case ; une
 * Note seule s'écrit sous la tête et reste jusqu'au passage suivant.
 */
export class Sequence {
  /** Position de la tête de lecture. */
  step = -1;
  /** Cases marquées : Notes seules, ou Mesure entière, qui cassent la série demandée. */
  readonly breaks: boolean[] = Array.from({ length: BAR_TICKS }, () => false);
  /** Mesures et Portées hors motif, reçues et pas encore finies. */
  private readonly wrong = new Set<string>();
  /** Celle en cours de jeu (null : aucune). */
  private playing: string | null = null;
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
    for (const event of events) if (event.type === "SERIES_BREAK" && isSheet(event.token)) this.wrong.add(event.token.id);
    for (const event of events) {
      if (event.type === "BAR_END") this.clearBar();
      if (event.type !== "BAR_START") continue;
      this.clearBar();
      this.step = 0;
      this.playing = event.token.id;
      if (this.wrong.has(this.playing)) this.breaks.fill(true);
      for (const bar of sheetBars(event.token)) {
        bar.slots.forEach((note, i) => {
          if (note) this.cells(note.shape)[i * SLOT_TICKS] = "bar";
        });
      }
    }
    for (const row of this.rows.values()) if (row[this.step] === "loose") row[this.step] = null;
    this.breaks[this.step] = this.playing !== null && this.wrong.has(this.playing);
    for (const event of events) {
      if (event.type === "SERIES_BREAK" && !isSheet(event.token)) this.breaks[this.step] = true;
      if (event.type !== "COLLECT" || isSheet(event.token)) continue;
      const row = this.cells(event.token.shape);
      row[this.step] ??= "loose";
    }
  }

  private clearBar(): void {
    if (this.playing !== null && this.wrong.delete(this.playing)) this.breaks.fill(false);
    this.playing = null;
    for (const row of this.rows.values()) row.forEach((cell, i) => cell === "bar" && (row[i] = null));
  }
}
