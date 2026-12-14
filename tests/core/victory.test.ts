import { describe, expect, it } from "vitest";
import { Simulation, type SourceSpec } from "../../src/core";
import { makeLevel, ofType, run } from "./helpers";

const FEED: SourceSpec = { x: 0, y: 1, dir: "RIGHT", interval: 4, degree: 0, timbre: "sine" };
/** Source sans rien devant : BLOCKED toutes les 4 ticks. */
const JAMMED: SourceSpec = { x: 0, y: 0, dir: "RIGHT", interval: 4, degree: 0, timbre: "sine" };

/** Source (0, 1) → tapis (1, 1) → Collecteur (2, 1) : la jauge (cible 1) se remplit au tick 1. */
function victorySim(stableTicks: number | undefined, sources: readonly SourceSpec[] = [FEED]): Simulation {
  const sim = new Simulation(
    makeLevel({
      sources,
      collectors: [{ x: 2, y: 1, expectedNote: 0, target: 1 }],
      ...(stableTicks === undefined ? {} : { stableTicks }),
    }),
  );
  sim.place("belt", 1, 1, "RIGHT");
  return sim;
}

const winTick = (sim: Simulation, limit: number): number | null => {
  for (let i = 0; i < limit; i++) {
    sim.step(sim.tick + 1);
    if (sim.completed) return sim.tick;
  }
  return null;
};

describe("Victoire et fenêtre de stabilité", () => {
  it("sans fenêtre, le niveau est gagné au tick où la jauge est pleine, même avec des BLOCKED", () => {
    expect(winTick(victorySim(undefined, [FEED, JAMMED]), 20)).toBe(1);
  });

  it("avec une fenêtre, il faut en plus N ticks consécutifs sans accroc (ce tick compris)", () => {
    expect(winTick(victorySim(4), 20)).toBe(3);
    expect(winTick(victorySim(1), 20)).toBe(1);
  });

  it("des BLOCKED répétés empêchent la victoire, jauge pleine ou non", () => {
    const sim = victorySim(4, [FEED, JAMMED]);
    expect(winTick(sim, 100)).toBeNull();
    const collector = sim.world.machines.find((m) => m?.kind === "collector");
    expect(collector).toMatchObject({ progress: 1 });
  });

  it("émet LEVEL_COMPLETE une seule fois, et la victoire reste acquise", () => {
    const sim = victorySim(4);
    const ticks = run(sim, 30);
    expect(ticks.findIndex((events) => ofType(events, "LEVEL_COMPLETE").length > 0)).toBe(3);
    expect(ofType(ticks.flat(), "LEVEL_COMPLETE")).toHaveLength(1);
    expect(sim.completed).toBe(true);
  });

  it("reset remet la fenêtre et la victoire à zéro", () => {
    const sim = victorySim(4);
    run(sim, 10);
    sim.reset();
    expect(sim.completed).toBe(false);
    expect(sim.world.calmTicks).toBe(0);
    expect(winTick(sim, 20)).toBe(3);
  });
});
