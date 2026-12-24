import { describe, expect, it } from "vitest";
import type { GameEvent, MusicNoteToken, Shape } from "../../src/core";
import { Sequence } from "../../src/ui/sequence";

const note = (shape: Shape): MusicNoteToken => ({ id: shape, degree: 0, octaveOffset: 0, shape });
const loose = (shape: Shape): GameEvent => ({ type: "COLLECT", x: 0, y: 0, token: note(shape) });
const barStart = (...steps: number[]): GameEvent => ({
  type: "BAR_START",
  x: 0,
  y: 0,
  token: { id: "b", printed: true, slots: Array.from({ length: 8 }, (_, i) => (steps.includes(i) ? note("triangle") : null)) },
});
const filled = (s: Sequence, shape: Shape, kind: string): number[] => s.cells(shape).flatMap((c, i) => (c === kind ? [i] : []));

describe("Séquenceur affiché", () => {
  it("écrit une Mesure en entier dès son début, la tête sur la première case, puis l'efface à sa fin", () => {
    const s = new Sequence();
    s.advance([]);
    s.advance([barStart(0, 2)]);
    expect([s.step, filled(s, "triangle", "bar")]).toEqual([0, [0, 4]]);
    for (let i = 0; i < 15; i++) s.advance([]);
    expect(s.step).toBe(15);
    s.advance([{ type: "BAR_END" }]);
    expect([s.step, filled(s, "triangle", "bar")]).toEqual([0, []]);
  });

  it("marque en rouge toute la durée d'une Mesure hors motif, puis efface", () => {
    const s = new Sequence();
    const wrong = barStart(0);
    if (wrong.type !== "BAR_START") throw new Error("BAR_START attendu");
    s.advance([{ type: "SERIES_BREAK", x: 0, y: 0, token: wrong.token, lost: 2 }, wrong]);
    for (let i = 0; i < 15; i++) s.advance([]);
    expect(s.breaks.every(Boolean)).toBe(true);
    s.advance([{ type: "BAR_END" }, { ...wrong, token: { ...wrong.token, id: "suivante" } }]);
    expect(s.breaks.some(Boolean)).toBe(false);
  });

  it("superpose les Mesures d'une Portée, une ligne par voix", () => {
    const s = new Sequence();
    const bass = { id: "b2", printed: true, slots: Array.from({ length: 8 }, (_, i) => (i === 0 ? note("square") : null)) };
    const hat = barStart(0, 1);
    if (hat.type !== "BAR_START" || !("slots" in hat.token)) throw new Error("Mesure attendue");
    s.advance([{ ...hat, token: { id: "p", bars: [hat.token, bass] } }]);
    expect([filled(s, "triangle", "bar"), filled(s, "square", "bar")]).toEqual([[0, 2], [0]]);
  });

  it("garde une Note seule jusqu'au passage suivant de la tête, et marque celles qui cassent la série", () => {
    const s = new Sequence();
    s.advance([]);
    s.advance([loose("circle"), { type: "SERIES_BREAK", x: 0, y: 0, token: note("circle"), lost: 0 }]);
    for (let i = 0; i < 15; i++) s.advance([]);
    expect([s.step, filled(s, "circle", "loose"), s.breaks[1]]).toEqual([0, [1], true]);
    s.advance([]);
    expect([filled(s, "circle", "loose"), s.breaks[1]]).toEqual([[], false]);
    expect(s.voices).toEqual(["circle"]);
  });
});
