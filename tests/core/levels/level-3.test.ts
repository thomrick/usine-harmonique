import { describe, expect, it } from "vitest";
import { LEVEL_3 } from "../../../src/core";
import { atLevel, buildLevel3, ofType, progressUntilDone, run } from "../helpers";

describe("Niveau 3 « Contretemps » — solution de référence", () => {
  it("commence après le Niveau 2 ; des cercles à chaque temps ne comptent pas", () => {
    const sim = atLevel(3);
    expect(sim.level).toBe(LEVEL_3);
    expect(Math.max(0, ...ofType(run(sim, 64).flat(), "GOAL_PROGRESS").map((e) => e.progress))).toBeLessThanOrEqual(1);
  });

  it("cercles à un temps sur deux : 10 triangle + cercle sur les temps 2 et 4, sans BLOCKED", () => {
    const sim = atLevel(3);
    buildLevel3(sim);
    const ticks = run(sim, 200);
    expect(ofType(ticks.flat(), "BLOCKED")).toEqual([]);
    expect(ticks.findIndex((e) => ofType(e, "LEVEL_COMPLETE").length > 0)).toBe(79);
    // Les 10 combinaisons se suivent, une par mesure et demie… soit une toutes les 2 noires (8 ticks).
    const steps = progressUntilDone(ticks).slice(-10);
    expect(steps.map(([, p]) => p)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(steps.every(([t], i) => i === 0 || t - (steps[i - 1]?.[0] ?? 0) === 8)).toBe(true);
    expect(steps.every(([t]) => Math.floor((t + sim.tick - 199) / 4) % 2 === 1)).toBe(true);
    expect(sim.level?.id).toBe("groove");
  });
});
