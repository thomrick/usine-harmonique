import { describe, expect, it } from "vitest";
import { clockEvents, DEFAULT_TIMING, positionOf, tickDurationSeconds } from "../../src/core";

describe("positionOf", () => {
  it("convertit un tick en mesure / temps / double-croche", () => {
    expect(positionOf(0, DEFAULT_TIMING)).toEqual({ bar: 0, beat: 0, sixteenth: 0 });
    expect(positionOf(5, DEFAULT_TIMING)).toEqual({ bar: 0, beat: 1, sixteenth: 1 });
    expect(positionOf(16, DEFAULT_TIMING)).toEqual({ bar: 1, beat: 0, sixteenth: 0 });
    expect(positionOf(31, DEFAULT_TIMING)).toEqual({ bar: 1, beat: 3, sixteenth: 3 });
  });

  it("rejette les ticks invalides", () => {
    expect(() => positionOf(-1, DEFAULT_TIMING)).toThrow(RangeError);
    expect(() => positionOf(1.5, DEFAULT_TIMING)).toThrow(RangeError);
  });
});

describe("clockEvents", () => {
  it("émet BAR puis BEAT (downbeat) sur le premier tick d'une mesure", () => {
    expect(clockEvents(16, DEFAULT_TIMING)).toEqual([
      { type: "BAR", tick: 16, bar: 1 },
      { type: "BEAT", tick: 16, beat: 0, isDownbeat: true },
    ]);
  });

  it("émet un BEAT simple sur les autres temps", () => {
    expect(clockEvents(8, DEFAULT_TIMING)).toEqual([
      { type: "BEAT", tick: 8, beat: 2, isDownbeat: false },
    ]);
  });

  it("n'émet rien entre les temps", () => {
    expect(clockEvents(3, DEFAULT_TIMING)).toEqual([]);
  });

  it("produit 4 temps et 1 mesure tous les 16 ticks", () => {
    const events = Array.from({ length: 16 }, (_, t) => clockEvents(t, DEFAULT_TIMING)).flat();
    expect(events.filter((e) => e.type === "BEAT")).toHaveLength(4);
    expect(events.filter((e) => e.type === "BAR")).toHaveLength(1);
  });
});

describe("tickDurationSeconds", () => {
  it("vaut 0.125 s à 120 BPM (double-croche)", () => {
    expect(tickDurationSeconds(DEFAULT_TIMING)).toBeCloseTo(0.125);
  });
});
