import { describe, expect, it } from "vitest";
import { machineAt, RECEIVER_QUEUE_MAX, Simulation, type SourceSpec } from "../../src/core";
import { makeSetup, mustPlace, ofType, placeRow, run, testLevel } from "./helpers";

/** Source en (0, 1), tapis en (1, 1), Récepteur en (2, 1). */
function direct(source: Partial<SourceSpec>): Simulation {
  const sim = new Simulation(
    makeSetup({ sources: [{ x: 0, y: 1, dir: "RIGHT", shape: "triangle", ...source }], collectors: [{ x: 2, y: 1 }] }),
  );
  mustPlace(sim, "belt", 1, 1);
  return sim;
}

/** Mesures imprimées aux emplacements 1 et 4, toutes les `interval` ticks, vers le Récepteur (11, 2). */
function barSim(interval: number): Simulation {
  const sim = new Simulation(
    makeSetup({
      width: 12,
      height: 5,
      sources: [
        { x: 0, y: 2, dir: "RIGHT", shape: "bar", interval },
        { x: 2, y: 1, dir: "DOWN", shape: "triangle", interval: 1 },
        { x: 5, y: 1, dir: "DOWN", shape: "circle", interval: 1 },
      ],
      collectors: [{ x: 11, y: 2 }],
    }),
  );
  mustPlace(sim, "belt", 1, 2);
  mustPlace(sim, "printer", 2, 2);
  mustPlace(sim, "belt", 10, 2);
  return sim;
}

/** [tick, forme] de chaque Note jouée. */
const plays = (sim: Simulation, ticks: number) =>
  run(sim, ticks).flatMap((events, tick) => ofType(events, "PLAY").map((e) => [tick, e.token.shape] as const));

describe("Récepteur : Notes", () => {
  it("joue chaque Note à l'instant où elle arrive, à la vitesse de la ligne", () => {
    expect(plays(direct({ interval: 3 }), 8)).toEqual([[1, "triangle"], [4, "triangle"], [7, "triangle"]]);
  });
});

describe("Récepteur : Mesures", () => {
  it("joue une Mesure dès sa réception, une case par croche", () => {
    const sim = barSim(64);
    const ticks = run(sim, 32);
    const start = ticks.findIndex((events) => ofType(events, "BAR_START").length > 0);
    expect(ofType(ticks[start] ?? [], "COLLECT")).toHaveLength(1);
    const notes = ticks.flatMap((events, tick) => ofType(events, "PLAY").map((e) => [tick - start, e.token.shape]));
    expect(notes).toEqual([[0, "triangle"], [6, "circle"]]);
    expect(ticks.findIndex((events) => ofType(events, "BAR_END").length > 0)).toBe(start + 16);
  });

  it("fait attendre une Mesure arrivée en avance, et la joue juste après, sans trou", () => {
    const starts = run(barSim(10), 60).flatMap((events, tick) => (ofType(events, "BAR_START").length > 0 ? [tick] : []));
    const [first = 0] = starts;
    expect(starts).toEqual([first, first + 16, first + 32, first + 48]);
  });

  it("une Mesure en retard commence à son arrivée, sans attendre un temps", () => {
    const starts = run(barSim(21), 60).flatMap((events, tick) => (ofType(events, "BAR_START").length > 0 ? [tick] : []));
    const [first = 0] = starts;
    expect(starts).toEqual([first, first + 21, first + 42]);
  });

  it("file pleine : les Mesures attendent sur le tapis, sans se perdre", () => {
    const sim = barSim(2);
    const events = run(sim, 60).flat();
    const collector = machineAt(sim.world, 11, 2);
    expect(collector?.kind === "collector" && collector.queue.length).toBe(RECEIVER_QUEUE_MAX);
    expect(ofType(events, "BLOCKED").some((e) => e.x === 10 && e.y === 2)).toBe(true);
  });

  it("une Note livrée pendant une Mesure est jouée aussitôt, par-dessus", () => {
    const sim = barSim(64);
    run(sim, 8);
    sim.world.items[2 * 12 + 10] = { token: { id: "x", degree: 0, octaveOffset: 0, shape: "square" }, enteredAt: sim.tick, transposedAt: null };
    expect(ofType(run(sim, 1).flat(), "PLAY").map((e) => e.token.shape)).toContain("square");
  });

  it("deux Récepteurs jouent leurs Mesures en même temps, chacun la sienne", () => {
    const sim = new Simulation(
      makeSetup({
        sources: [{ x: 0, y: 0, dir: "RIGHT", shape: "bar" }, { x: 0, y: 2, dir: "RIGHT", shape: "bar" }],
        collectors: [{ x: 3, y: 0 }, { x: 5, y: 2 }],
      }),
    );
    placeRow(sim, "belt", 1, 2, 0);
    placeRow(sim, "belt", 1, 4, 2);
    const starts = run(sim, 6).flatMap((events, tick) => ofType(events, "BAR_START").map((e) => [tick, e.y]));
    expect(starts).toEqual([[2, 0], [4, 2]]);
  });
});

describe("Demande de Mesures", () => {
  const T = "triangle";
  const bars = (slots: readonly ("triangle" | "circle" | null)[]) =>
    [{ ...testLevel(), quotas: [{ kind: "bar", slots, count: 2 }] as const }];

  /** Mesures comptées en 40 ticks, pour des triangles aux emplacements 1 et 3. */
  const counted = (slots: readonly ("triangle" | "circle" | null)[]): number => {
    const sim = new Simulation(
      makeSetup({
        width: 12,
        height: 5,
        levels: bars(slots),
        sources: [
          { x: 0, y: 2, dir: "RIGHT", shape: "bar" },
          { x: 2, y: 1, dir: "DOWN", shape: T },
          { x: 4, y: 1, dir: "DOWN", shape: T },
        ],
        collectors: [{ x: 11, y: 2 }],
      }),
    );
    mustPlace(sim, "belt", 1, 2);
    mustPlace(sim, "printer", 2, 2);
    mustPlace(sim, "belt", 10, 2);
    return ofType(run(sim, 40).flat(), "GOAL_PROGRESS").length;
  };

  it("ne compte que les Mesures imprimées exactement comme demandé", () => {
    expect(counted([T, null, T, null, null, null, null, null])).toBe(2);
    expect(counted([T, null, null, null, null, null, null, null])).toBe(0);
    expect(counted([T, null, T, null, T, null, null, null])).toBe(0);
    expect(counted([T, null, "circle", null, null, null, null, null])).toBe(0);
  });
});
