import { describe, expect, it } from "vitest";
import { Simulation, splitDirection } from "../../src/core";
import { makeLevel, ofType, placeRow, run } from "./helpers";

/** Source en (0, 1) vers la droite, un La toutes les 2 ticks, Diviseur en (1, 1) orienté à droite. */
function splitterSim(overrides: Parameters<typeof makeLevel>[0] = {}): Simulation {
  const sim = new Simulation(
    makeLevel({ sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 2, degree: 0, timbre: "sine" }], ...overrides }),
  );
  const placed = sim.place("splitter", 1, 1, "RIGHT");
  if (!placed.ok) throw new Error(placed.reason);
  return sim;
}

describe("Diviseur", () => {
  it("place ses sorties à gauche et à droite de son orientation", () => {
    expect(splitDirection("RIGHT", "LEFT")).toBe("UP");
    expect(splitDirection("RIGHT", "RIGHT")).toBe("DOWN");
    expect(splitDirection("UP", "LEFT")).toBe("LEFT");
    expect(splitDirection("DOWN", "LEFT")).toBe("RIGHT");
  });

  it("traverse en 1 tick et alterne strictement, en commençant à gauche", () => {
    const sim = splitterSim();
    placeRow(sim, "belt", 1, 7, 0);
    placeRow(sim, "belt", 1, 7, 2);
    const ticks = run(sim, 6);
    expect(ofType(ticks[0] ?? [], "SPLIT")).toEqual([]);
    const splits = ticks.flatMap((events, tick) => ofType(events, "SPLIT").map((e) => [tick, e.side, e.token.id]));
    expect(splits).toEqual([
      [1, "LEFT", "n0"],
      [3, "RIGHT", "n1"],
      [5, "LEFT", "n2"],
    ]);
    const moves = ofType(ticks.flat(), "MOVE").filter((e) => e.fromX === 1 && e.fromY === 1);
    expect(moves.map((e) => [e.toX, e.toY])).toEqual([
      [1, 0],
      [1, 2],
      [1, 0],
    ]);
  });

  it("émet SPLIT juste avant le MOVE de la particule qui sort", () => {
    const sim = splitterSim();
    sim.place("belt", 1, 0, "RIGHT");
    const events = run(sim, 2)[1] ?? [];
    const types = events.map((e) => e.type);
    expect(types.indexOf("SPLIT")).toBe(types.indexOf("MOVE") - 1);
  });

  it("n'accepte une particule que par l'arrière", () => {
    const sim = new Simulation(makeLevel({ sources: [{ x: 1, y: 0, dir: "DOWN", interval: 4, degree: 0, timbre: "sine" }] }));
    sim.place("splitter", 1, 1, "RIGHT");
    const events = run(sim, 1).flat();
    expect(ofType(events, "SPAWN")).toEqual([]);
    expect(ofType(events, "BLOCKED").map((e) => [e.x, e.y])).toEqual([[1, 0]]);
  });

  it("attend (BLOCKED) si la sortie visée est occupée, sans basculer sur l'autre", () => {
    const sim = splitterSim();
    sim.place("belt", 1, 2, "RIGHT"); // seule la sortie droite existe
    const blocked = run(sim, 4).flat();
    expect(ofType(blocked, "SPLIT")).toEqual([]);
    expect(ofType(blocked, "BLOCKED").some((e) => e.x === 1 && e.y === 1 && e.token.id === "n0")).toBe(true);
    expect(sim.world.items[sim.world.width * 2 + 1]).toBeNull();

    sim.place("belt", 1, 0, "RIGHT"); // la sortie gauche se libère
    const splits = ofType(run(sim, 3).flat(), "SPLIT");
    expect(splits.map((e) => [e.side, e.token.id])).toEqual([
      ["LEFT", "n0"],
      ["RIGHT", "n1"],
    ]);
  });

  it("aiguille directement dans des collecteurs", () => {
    const sim = splitterSim({
      collectors: [
        { x: 1, y: 0, expectedDegree: 0, target: 2 },
        { x: 1, y: 2, expectedDegree: 0, target: 2 },
      ],
    });
    const events = run(sim, 8).flat();
    expect(ofType(events, "SPLIT").map((e) => e.side)).toEqual(["LEFT", "RIGHT", "LEFT", "RIGHT"]);
    expect(ofType(events, "COLLECT_SUCCESS").map((e) => [e.x, e.y, e.progress])).toEqual([
      [1, 0, 1],
      [1, 2, 1],
      [1, 0, 2],
      [1, 2, 2],
    ]);
    expect(sim.completed).toBe(true);
  });

  it("reset remet l'alternance à gauche", () => {
    const sim = splitterSim();
    sim.place("belt", 1, 0, "RIGHT");
    sim.place("belt", 1, 2, "RIGHT");
    run(sim, 2); // n0 est parti à gauche : la prochaine sortie est à droite
    sim.reset();
    const splits = ofType(run(sim, 2).flat(), "SPLIT");
    expect(splits.map((e) => e.side)).toEqual(["LEFT"]);
  });

  it("garde son alternance quand on le tourne", () => {
    const sim = splitterSim();
    sim.place("belt", 1, 0, "RIGHT");
    sim.place("belt", 1, 2, "RIGHT");
    run(sim, 2);
    const machine = sim.world.machines[sim.world.width + 1];
    sim.rotate(1, 1);
    expect(machine).toMatchObject({ kind: "splitter", dir: "DOWN", nextSide: "RIGHT" });
  });
});
