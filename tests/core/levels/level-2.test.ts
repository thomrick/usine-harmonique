import { describe, expect, it } from "vitest";
import { LEVEL_2, Simulation } from "../../../src/core";
import { buildLevel1, buildLevel2, makeSetup, mustPlace, ofType, run } from "../helpers";

/** Partie au début du Niveau 2 : le Niveau 1 vient d'être résolu (tick 80), dans le même monde. */
function atLevel2(): Simulation {
  const sim = new Simulation();
  buildLevel1(sim);
  run(sim, 81);
  return sim;
}

describe("Niveau 2 « Premier Rythme » — solution de référence", () => {
  it("commence juste après le Niveau 1, dans le même monde, avec les cercles qui jouent toujours", () => {
    const sim = atLevel2();
    expect(sim.level).toBe(LEVEL_2);
    expect(sim.world.progress).toBe(0);
    const events = run(sim, 16).flat();
    expect(ofType(events, "COLLECT").every((e) => e.token.shape === "circle")).toBe(true);
    expect(ofType(events, "COLLECT")).toHaveLength(4);
    expect(ofType(events, "GOAL_PROGRESS")).toEqual([]);
  });

  it("livre 30 triangles au bloc central et termine le niveau 124 ticks après la pose (tick 205), sans BLOCKED ; le Niveau 3 enchaîne", () => {
    const sim = atLevel2();
    buildLevel2(sim);
    const ticks = run(sim, 200);
    const progress = ticks.flatMap((events) => ofType(events, "GOAL_PROGRESS").map((e) => e.progress));
    expect(progress).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(ticks.findIndex((events) => ofType(events, "LEVEL_COMPLETE").length > 0)).toBe(124);
    expect(ofType(ticks.flat(), "BLOCKED")).toEqual([]);
    expect(ofType(ticks.flat(), "LEVEL_COMPLETE")).toEqual([{ type: "LEVEL_COMPLETE", levelId: "level-2", nextLevelId: "level-3" }]);
    expect(sim.level?.id).toBe("level-3");
  });

  it("un triangle compte quelle que soit sa note : le charleston n'a pas de hauteur", () => {
    for (const degree of [0, 2, 4]) {
      const sim = new Simulation(
        makeSetup({
          sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 2, degree, shape: "triangle" }],
          collectors: [{ x: 2, y: 1 }],
          levels: [LEVEL_2],
        }),
      );
      mustPlace(sim, "belt", 1, 1);
      expect(ofType(run(sim, 6).flat(), "GOAL_PROGRESS").map((e) => e.progress)).toEqual([1, 2, 3]);
    }
  });

  it("ne compte ni les cercles ni les carrés", () => {
    for (const shape of ["circle", "square"] as const) {
      const sim = new Simulation(
        makeSetup({ sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 2, shape }], collectors: [{ x: 2, y: 1 }], levels: [LEVEL_2] }),
      );
      mustPlace(sim, "belt", 1, 1);
      expect(ofType(run(sim, 6).flat(), "GOAL_PROGRESS")).toEqual([]);
    }
  });
});
