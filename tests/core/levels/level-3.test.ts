import { describe, expect, it } from "vitest";
import { LEVEL_3, Simulation } from "../../../src/core";
import { buildLevel1, buildLevel2, buildLevel3, makeSetup, mustPlace, ofType, run } from "../helpers";

/** Partie au début du Niveau 3 : Niveaux 1 et 2 résolus dans le même monde (tick 205). */
function atLevel3(): Simulation {
  const sim = new Simulation();
  buildLevel1(sim);
  run(sim, 81);
  buildLevel2(sim);
  run(sim, 125);
  return sim;
}

describe("Niveau 3 « Ligne de Basse » — solution de référence", () => {
  it("commence juste après le Niveau 2, avec cercles et triangles qui jouent toujours", () => {
    const sim = atLevel3();
    expect(sim.level).toBe(LEVEL_3);
    expect(sim.world.progress).toBe(0);
    const shapes = new Set(ofType(run(sim, 16).flat(), "COLLECT").map((e) => e.token.shape));
    expect([...shapes].sort()).toEqual(["circle", "triangle"]);
  });

  it("livre 20 carrés Do au bloc central et termine le niveau 81 ticks après la pose, sans BLOCKED ; le Niveau 4 enchaîne", () => {
    const sim = atLevel3();
    buildLevel3(sim);
    const ticks = run(sim, 200);
    const progress = ticks.flatMap((events) => ofType(events, "GOAL_PROGRESS").map((e) => e.progress));
    expect(progress).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(ticks.findIndex((events) => ofType(events, "LEVEL_COMPLETE").length > 0)).toBe(81);
    expect(ofType(ticks.flat(), "LEVEL_COMPLETE")).toEqual([{ type: "LEVEL_COMPLETE", levelId: "level-3", nextLevelId: "level-4" }]);
    expect(ofType(ticks.flat(), "BLOCKED")).toEqual([]);
    expect(sim.level?.id).toBe("level-4");
  });

  it("ne compte que les carrés Do : ni une autre note, ni les cercles, ni les triangles", () => {
    const cases = [
      { shape: "square", degree: 2 },
      { shape: "circle", degree: 0 },
      { shape: "triangle", degree: 0 },
    ] as const;
    for (const { shape, degree } of cases) {
      const sim = new Simulation(
        makeSetup({ sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 2, degree, shape }], collectors: [{ x: 2, y: 1 }], levels: [LEVEL_3] }),
      );
      mustPlace(sim, "belt", 1, 1);
      expect(ofType(run(sim, 6).flat(), "GOAL_PROGRESS")).toEqual([]);
    }
  });

  it("compte un carré Do", () => {
    const sim = new Simulation(
      makeSetup({ sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 2, shape: "square" }], collectors: [{ x: 2, y: 1 }], levels: [LEVEL_3] }),
    );
    mustPlace(sim, "belt", 1, 1);
    expect(ofType(run(sim, 6).flat(), "GOAL_PROGRESS").map((e) => e.progress)).toEqual([1, 2, 3]);
  });
});
