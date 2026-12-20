import { describe, expect, it } from "vitest";
import { LEVEL_1, Simulation } from "../../../src/core";
import { buildLevel1, mustPlace, ofType, run } from "../helpers";

describe("Niveau 1 « Premiers Cercles » — solution de référence", () => {
  it("livre 20 cercles Do au bloc central et termine le niveau au tick 80", () => {
    const sim = new Simulation();
    expect(sim.level).toBe(LEVEL_1);
    buildLevel1(sim);
    const ticks = run(sim, 81);
    const progress = ticks.flatMap((events) => ofType(events, "GOAL_PROGRESS").map((e) => e.progress));
    expect(progress).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(ticks.findIndex((events) => ofType(events, "LEVEL_COMPLETE").length > 0)).toBe(80);
    expect(ofType(ticks.flat(), "BLOCKED")).toEqual([]);
    expect(sim.completed).toBe(true);
  });

  it("une Source sur un gisement de carrés ne fait pas avancer le niveau", () => {
    const sim = new Simulation();
    mustPlace(sim, "source", 50, 41, "DOWN");
    for (const y of [42, 43, 44]) mustPlace(sim, "belt", 50, y, "DOWN");
    mustPlace(sim, "collector", 50, 45);
    const events = run(sim, 40).flat();
    expect(ofType(events, "COLLECT").length).toBeGreaterThan(5);
    expect(ofType(events, "COLLECT").every((e) => e.token.shape === "square")).toBe(true);
    expect(sim.world.progress).toBe(0);
  });
});
