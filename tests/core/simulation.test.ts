import { describe, expect, it } from "vitest";
import { Simulation } from "../../src/core";

describe("Simulation", () => {
  it("avance tick par tick et expose l'état courant", () => {
    const sim = new Simulation();
    expect(sim.state.tick).toBe(-1);
    sim.step(0);
    sim.step(1);
    expect(sim.state.tick).toBe(1);
  });

  it("est déterministe : deux simulations produisent les mêmes événements", () => {
    const run = () => {
      const sim = new Simulation();
      return Array.from({ length: 64 }, (_, t) => sim.step(t));
    };
    expect(run()).toEqual(run());
  });

  it("refuse un tick sauté (désynchronisation)", () => {
    const sim = new Simulation();
    sim.step(0);
    expect(() => sim.step(2)).toThrow(RangeError);
  });

  it("repart de zéro après reset", () => {
    const sim = new Simulation();
    sim.step(0);
    sim.reset();
    expect(() => sim.step(0)).not.toThrow();
  });
});
