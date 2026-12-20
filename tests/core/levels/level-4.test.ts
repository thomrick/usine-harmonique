import { describe, expect, it } from "vitest";
import { LEVEL_4, Simulation } from "../../../src/core";
import { buildLevel1, buildLevel2, buildLevel3, buildLevel4, ofType, run } from "../helpers";

/** Partie au début du Niveau 4 : Niveaux 1 à 3 résolus dans le même monde. */
function atLevel4(): Simulation {
  const sim = new Simulation();
  buildLevel1(sim);
  run(sim, 81);
  buildLevel2(sim);
  run(sim, 125);
  buildLevel3(sim);
  run(sim, 82);
  return sim;
}

describe("Niveau 4 « Le Groove » — solution de référence", () => {
  it("commence après le Niveau 3 ; les lignes laissées telles quelles ne font pas le motif", () => {
    const sim = atLevel4();
    expect(sim.level).toBe(LEVEL_4);
    const progress = ofType(run(sim, 64).flat(), "GOAL_PROGRESS").map((e) => e.progress);
    expect(Math.max(0, ...progress)).toBeLessThanOrEqual(1);
  });

  it("joue 16 temps d'affilée (triangle + cercle, triangle + carré) et termine le niveau 69 ticks après les changements, sans BLOCKED", () => {
    const sim = atLevel4();
    buildLevel4(sim);
    const ticks = run(sim, 200);
    const events = ticks.flat();
    expect(ofType(events, "BLOCKED")).toEqual([]);
    const done = ticks.findIndex((e) => ofType(e, "LEVEL_COMPLETE").length > 0);
    expect(done).toBe(69);
    // Les 16 derniers temps se suivent à une noire d'écart, sans casser la série.
    const steps = ticks.flatMap((e, i) => ofType(e, "GOAL_PROGRESS").map((g) => [i, g.progress] as const));
    const last16 = steps.slice(-16);
    expect(last16.map(([, p]) => p)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
    expect(last16.every(([t], i) => i === 0 || t - (last16[i - 1]?.[0] ?? 0) === 4)).toBe(true);
    expect(sim.completed).toBe(true);
  });
});
