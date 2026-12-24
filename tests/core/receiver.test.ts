import { describe, expect, it } from "vitest";
import { directionVector, RECEIVER_QUEUE_MAX, Simulation, type SourceSpec, type Direction } from "../../src/core";
import { makeSetup, mustPlace, ofType, run, testLevel } from "./helpers";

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
    expect(sim.world.receiver.queue.length).toBe(RECEIVER_QUEUE_MAX);
    expect(ofType(events, "BLOCKED").some((e) => e.x === 10 && e.y === 2)).toBe(true);
  });

  it("une Note livrée pendant une Mesure est jouée aussitôt, par-dessus", () => {
    const sim = barSim(64);
    run(sim, 8);
    sim.world.items[2 * 12 + 10] = { token: { id: "x", degree: 0, octaveOffset: 0, shape: "square" }, enteredAt: sim.tick, transposedAt: null };
    expect(ofType(run(sim, 1).flat(), "PLAY").map((e) => e.token.shape)).toContain("square");
  });
});

/** Case à `n` pas de (x, y) vers `dir`. */
function step(x: number, y: number, dir: Direction, n: number): { x: number; y: number } {
  const v = directionVector(dir);
  return { x: x + v.x * n, y: y + v.y * n };
}

describe("Récepteur : plusieurs entrées, une seule lecture", () => {
  /** Bloc de 3 × 3 en (4..6, 4..6), une Source et un tapis devant chaque entrée. */
  function hubSim(shape: "bar" | "triangle", interval = 1000): Simulation {
    const sim = new Simulation(
      makeSetup({
        width: 11,
        height: 11,
        hub: { x: 4, y: 4, size: 3, entriesPerSide: 1 },
        // Ordre de déclaration et des cases sans rapport avec la priorité.
        sources: [
          { x: 5, y: 9, dir: "UP", shape, interval },
          { x: 9, y: 5, dir: "LEFT", shape, interval },
          { x: 5, y: 1, dir: "DOWN", shape, interval },
          { x: 1, y: 5, dir: "RIGHT", shape, interval },
        ],
      }),
    );
    mustPlace(sim, "belt", 5, 8, "UP");
    mustPlace(sim, "belt", 8, 5, "LEFT");
    mustPlace(sim, "belt", 5, 2, "DOWN");
    mustPlace(sim, "belt", 2, 5, "RIGHT");
    return sim;
  }

  it("empile les Mesures arrivées ensemble : gauche, haut, droite, bas, puis les joue l'une après l'autre", () => {
    const starts = run(hubSim("bar"), 70).flatMap((events, tick) => ofType(events, "BAR_START").map((e) => [tick, e.x, e.y]));
    expect(starts).toEqual([[1, 3, 5], [17, 5, 3], [33, 7, 5], [49, 5, 7]]);
  });

  it.each([
    ["gauche", "de bas en haut", "RIGHT", [[2, 6], [2, 5], [2, 4]]],
    ["haut", "de gauche à droite", "DOWN", [[4, 2], [5, 2], [6, 2]]],
    ["droit", "de haut en bas", "LEFT", [[8, 4], [8, 5], [8, 6]]],
    ["bas", "de droite à gauche", "UP", [[6, 8], [5, 8], [4, 8]]],
  ] as const)("côté %s : empile les Mesures %s", (_side, _order, dir, cells) => {
    // Une Source derrière chaque tapis, déclarées dans l'ordre inverse de la priorité.
    const sources = [...cells].reverse()
      .map(([x, y]) => ({ ...step(x, y, dir, -1), dir, shape: "bar", interval: 1000 }) as const);
    const sim = new Simulation(makeSetup({ width: 11, height: 11, hub: { x: 4, y: 4, size: 3, entriesPerSide: 3 }, sources }));
    for (const [x, y] of cells) mustPlace(sim, "belt", x, y, dir);
    const starts = run(sim, 40).flatMap((events) => ofType(events, "BAR_START").map((e) => [e.x, e.y]));
    expect(starts).toEqual(cells.map(([x, y]) => step(x, y, dir, 1)).map((c) => [c.x, c.y]));
  });

  it("quand il ne reste qu'une place dans la file, elle va à l'entrée prioritaire", () => {
    const sim = hubSim("bar", 1);
    const collects = run(sim, 18).map((events) => ofType(events, "COLLECT").map((e) => [e.x, e.y]));
    expect(collects[1]).toHaveLength(4);
    // Une Mesure part en lecture au tick 1 : une seule place libre au tick 2, puis une autre après le tick 17.
    expect(collects[2]).toEqual([[3, 5]]);
    expect(collects.slice(3, 18).flat()).toEqual([]);
    expect(run(sim, 1).flatMap((events) => ofType(events, "COLLECT").map((e) => [e.x, e.y]))).toEqual([[3, 5]]);
  });

  it("des Notes arrivées ensemble sont jouées ensemble", () => {
    expect(ofType(run(hubSim("triangle"), 2).flat(), "PLAY")).toHaveLength(4);
  });

  it("un Imprimeur collé à une entrée respecte la même priorité", () => {
    const sim = new Simulation(
      makeSetup({
        width: 22,
        height: 5,
        sources: [{ x: 0, y: 2, dir: "RIGHT", shape: "bar", interval: 1000 }, { x: 14, y: 2, dir: "LEFT", shape: "bar", interval: 1000 }],
        // Priorité à l'entrée de l'Imprimeur.
        collectors: [{ x: 9, y: 2 }, { x: 10, y: 2 }],
      }),
    );
    mustPlace(sim, "printer", 1, 2);
    for (const x of [13, 12, 11]) mustPlace(sim, "belt", x, 2, "LEFT");
    const starts = run(sim, 20).flatMap((events) => ofType(events, "BAR_START").map((e) => e.x));
    expect(starts).toEqual([9, 10]);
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
