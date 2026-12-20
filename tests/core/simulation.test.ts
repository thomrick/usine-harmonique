import { describe, expect, it } from "vitest";
import { Simulation } from "../../src/core";
import { run } from "./helpers";
import { buildLevel1 } from "./levels/solutions";

describe("Simulation", () => {
  it("avance tick par tick et refuse un tick sauté", () => {
    const sim = new Simulation();
    expect(sim.tick).toBe(-1);
    sim.step(0);
    expect(sim.tick).toBe(0);
    expect(() => sim.step(2)).toThrow(RangeError);
  });

  it("place toujours le BEAT en tête des événements du tick", () => {
    const sim = new Simulation();
    buildLevel1(sim);
    const ticks = run(sim, 16);
    ticks.forEach((events, tick) => {
      if (tick % 4 === 0) expect(events[0]).toMatchObject({ type: "BEAT", tick });
      else expect(events.some((e) => e.type === "BEAT")).toBe(false);
    });
  });

  it("est déterministe : deux parties identiques produisent les mêmes événements", () => {
    const play = () => {
      const sim = new Simulation();
      buildLevel1(sim);
      return run(sim, 64);
    };
    expect(play()).toEqual(play());
  });

  it("reset vide les particules mais garde les machines posées et la progression", () => {
    const sim = new Simulation();
    buildLevel1(sim);
    run(sim, 48);
    const progress = sim.world.progress;
    expect(progress).toBe(2);
    sim.reset();
    expect(sim.tick).toBe(-1);
    expect(sim.world.items.every((slot) => slot === null)).toBe(true);
    expect(sim.world.machines.filter((m) => m !== null)).toHaveLength(7 + 24);
    expect(sim.world.progress).toBe(progress);
    expect(run(sim, 1)[0]?.find((e) => e.type === "SPAWN")?.token.id).toBe("n0");
  });
});
