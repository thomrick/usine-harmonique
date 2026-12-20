import { describe, expect, it } from "vitest";
import { LEVEL_6 } from "../../../src/core";
import { atLevel, buildLevel6, ofType, run, streakOf } from "../helpers";

describe("Niveau 6 « Le Groove » — solution de référence", () => {
  it("commence après le Niveau 5 ; des cercles à chaque temps ne font pas le motif", () => {
    const sim = atLevel(6);
    expect(sim.level).toBe(LEVEL_6);
    expect(Math.max(0, ...ofType(run(sim, 64).flat(), "GOAL_PROGRESS").map((e) => e.progress))).toBeLessThanOrEqual(1);
  });

  it("joue 16 temps d'affilée (triangle + cercle, triangle + carré) et termine la partie, sans BLOCKED", () => {
    const sim = atLevel(6);
    buildLevel6(sim);
    const ticks = run(sim, 200);
    expect(ofType(ticks.flat(), "BLOCKED")).toEqual([]);
    expect(ticks.findIndex((e) => ofType(e, "LEVEL_COMPLETE").length > 0)).toBe(63);
    expect(streakOf(ticks)).toBe(true);
    expect(sim.completed).toBe(true);
  });
});
