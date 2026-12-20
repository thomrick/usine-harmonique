import { describe, expect, it } from "vitest";
import { LEVEL_5 } from "../../../src/core";
import { atLevel, buildLevel5, ofType, run, streakOf } from "../helpers";

describe("Niveau 5 « Contretemps » — solution de référence", () => {
  it("commence après le Niveau 4 ; des carrés à chaque temps ne font pas le motif", () => {
    const sim = atLevel(5);
    expect(sim.level).toBe(LEVEL_5);
    expect(Math.max(0, ...ofType(run(sim, 64).flat(), "GOAL_PROGRESS").map((e) => e.progress))).toBeLessThanOrEqual(1);
  });

  it("joue 16 temps d'affilée (triangle seul, triangle + carré) et termine le niveau, sans BLOCKED, malgré les cercles", () => {
    const sim = atLevel(5);
    buildLevel5(sim);
    const ticks = run(sim, 200);
    expect(ofType(ticks.flat(), "BLOCKED")).toEqual([]);
    expect(ticks.findIndex((e) => ofType(e, "LEVEL_COMPLETE").length > 0)).toBe(67);
    expect(streakOf(ticks)).toBe(true);
    expect(sim.level?.id).toBe("level-6");
  });
});
