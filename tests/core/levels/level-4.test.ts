import { describe, expect, it } from "vitest";
import { LEVEL_4, type Simulation } from "../../../src/core";
import { atLevel, buildLevel4, ofType, run, streakOf } from "../helpers";

describe("Niveau 4 « Cercle et Charleston » — solution de référence", () => {
  it("commence après le Niveau 3 ; les lignes laissées telles quelles ne font pas le motif", () => {
    const sim: Simulation = atLevel(4);
    expect(sim.level).toBe(LEVEL_4);
    expect(Math.max(0, ...ofType(run(sim, 64).flat(), "GOAL_PROGRESS").map((e) => e.progress))).toBe(0);
  });

  it("joue 16 temps d'affilée (triangle + cercle) et termine le niveau, sans BLOCKED, malgré les carrés", () => {
    const sim = atLevel(4);
    buildLevel4(sim);
    const ticks = run(sim, 200);
    expect(ofType(ticks.flat(), "BLOCKED")).toEqual([]);
    expect(ofType(ticks.flat(), "COLLECT").some((e) => e.token.shape === "square")).toBe(true);
    expect(ticks.findIndex((e) => ofType(e, "LEVEL_COMPLETE").length > 0)).toBe(65);
    expect(streakOf(ticks)).toBe(true);
    expect(sim.level?.id).toBe("level-5");
  });
});
