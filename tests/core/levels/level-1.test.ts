import { describe, expect, it } from "vitest";
import { LEVEL_1, Simulation } from "../../../src/core";
import { buildLevel1, ofType, run } from "../helpers";

describe("Niveau 1 « Premier Accord » — solution de référence", () => {
  it("gagne au tick 36 avec deux Transpositeurs, sans fausse note", () => {
    const sim = new Simulation(LEVEL_1);
    buildLevel1(sim, [3, 5]);
    const events = run(sim, 36).flat();
    expect(sim.completed).toBe(false);
    events.push(...(run(sim, 1)[0] ?? []));
    expect(sim.completed).toBe(true);
    expect(ofType(events, "COLLECT_FAIL")).toEqual([]);
  });
});
