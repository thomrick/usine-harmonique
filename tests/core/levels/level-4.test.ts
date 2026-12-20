import { describe, expect, it } from "vitest";
import { LEVEL_4 } from "../../../src/core";
import { atLevel, buildLevel4, ofType, progressUntilDone, run } from "../helpers";

describe("Niveau 4 « Le Groove » — solution de référence", () => {
  it("commence après le Niveau 3 ; les cercles seuls ne suffisent pas : la part des carrés reste vide", () => {
    const sim = atLevel(4);
    expect(sim.level).toBe(LEVEL_4);
    run(sim, 64);
    expect(sim.world.counts[0]).toBe(0);
  });

  it("une ligne de carrés sur les temps 1 et 3 : 10 de chaque combinaison et la partie est finie, sans BLOCKED", () => {
    const sim = atLevel(4);
    buildLevel4(sim);
    const ticks = run(sim, 200);
    expect(ofType(ticks.flat(), "BLOCKED")).toEqual([]);
    expect(ticks.findIndex((e) => ofType(e, "LEVEL_COMPLETE").length > 0)).toBe(83);
    const steps = progressUntilDone(ticks).slice(-20);
    expect(steps.map(([, p]) => p)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(steps.every(([t], i) => i === 0 || t - (steps[i - 1]?.[0] ?? 0) === 4)).toBe(true);
    expect(ofType(ticks.flat(), "GOAL_PROGRESS").filter((e) => e.levelId === "groove").at(-1)?.counts).toEqual([10, 10]);
    expect(sim.completed).toBe(true);
  });
});
