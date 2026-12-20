import { describe, expect, it } from "vitest";
import { LEVEL_2 } from "../../../src/core";
import { atLevel, buildLevel2, ofType, run } from "../helpers";

describe("Niveau 2 « Mélodie » — solution de référence", () => {
  it("commence après le Niveau 1 ; la ligne de triangles remplit déjà sa part", () => {
    const sim = atLevel(2);
    expect(sim.level).toBe(LEVEL_2);
    run(sim, 60);
    expect(sim.world.counts).toEqual([10, 0]);
  });

  it("une ligne de cercles en plus termine le niveau (10 triangles et 10 cercles), sans BLOCKED", () => {
    const sim = atLevel(2);
    buildLevel2(sim);
    const ticks = run(sim, 80);
    expect(ofType(ticks.flat(), "BLOCKED")).toEqual([]);
    expect(ticks.findIndex((e) => ofType(e, "LEVEL_COMPLETE").length > 0)).toBe(43);
    const last = ofType(ticks.flat(), "GOAL_PROGRESS").filter((e) => e.levelId === "melodie").at(-1);
    expect(last?.counts).toEqual([10, 10]);
    expect(sim.level?.id).toBe("contretemps");
  });
});
