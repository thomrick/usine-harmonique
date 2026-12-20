import { describe, expect, it } from "vitest";
import { LEVEL_1, Simulation } from "../../../src/core";
import { buildLevel1, makeSetup, mustPlace, ofType, progressUntilDone, run } from "../helpers";

describe("Niveau 1 « Premier Rythme » — solution de référence", () => {
  it("livre 10 triangles au bloc central et termine le niveau, sans BLOCKED", () => {
    const sim = new Simulation();
    expect(sim.level).toBe(LEVEL_1);
    buildLevel1(sim);
    const ticks = run(sim, 80);
    expect(progressUntilDone(ticks).map(([, p]) => p)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(ticks.findIndex((e) => ofType(e, "LEVEL_COMPLETE").length > 0)).toBe(41);
    expect(ofType(ticks.flat(), "BLOCKED")).toEqual([]);
    expect(sim.level?.id).toBe("melodie");
  });

  it("un triangle compte quelle que soit sa note ; cercles et carrés ne comptent pas", () => {
    for (const [shape, degree, counted] of [
      ["triangle", 2, true],
      ["circle", 0, false],
      ["square", 0, false],
    ] as const) {
      const sim = new Simulation(
        makeSetup({ sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 2, degree, shape }], collectors: [{ x: 2, y: 1 }], levels: [LEVEL_1] }),
      );
      mustPlace(sim, "belt", 1, 1);
      expect(ofType(run(sim, 6).flat(), "GOAL_PROGRESS").length > 0).toBe(counted);
    }
  });
});
