import { describe, expect, it } from "vitest";
import { Simulation } from "../../src/core";
import { makeSetup, ofType, placeRow, run } from "./helpers";

const sourceAt = (interval = 4) =>
  makeSetup({ sources: [{ x: 0, y: 1, dir: "RIGHT", interval, degree: 0, shape: "circle" }] });

describe("Source", () => {
  it("pose une particule devant elle au tick 0 (SPAWN)", () => {
    const sim = new Simulation(sourceAt());
    placeRow(sim, "belt", 1, 5, 1);
    const [tick0] = run(sim, 1);
    expect(ofType(tick0 ?? [], "SPAWN")).toEqual([
      { type: "SPAWN", x: 1, y: 1, token: { id: "n0", degree: 0, octaveOffset: 0, shape: "circle" } },
    ]);
  });

  it("émet BLOCKED sur sa propre case et garde le même token si sa sortie est bloquée", () => {
    const sim = new Simulation(sourceAt());
    const ticks = run(sim, 5);
    const blocked = ticks.flatMap((events) => ofType(events, "BLOCKED"));
    expect(blocked.map((e) => [e.x, e.y, e.token.id])).toEqual([
      [0, 1, "n0"],
      [0, 1, "n0"],
    ]);
    expect(ticks.slice(1, 4).flat().filter((e) => e.type !== "BEAT")).toEqual([]);
  });

  it("sort le token retenu dès que la case se libère", () => {
    const sim = new Simulation(sourceAt());
    run(sim, 1);
    placeRow(sim, "belt", 1, 2, 1);
    const tick4 = run(sim, 4)[3] ?? [];
    expect(ofType(tick4, "SPAWN").map((e) => e.token.id)).toEqual(["n0"]);
  });
});

describe("Tapis", () => {
  it("déplace une particule d'une case par tick", () => {
    const sim = new Simulation(sourceAt());
    placeRow(sim, "belt", 1, 5, 1);
    const ticks = run(sim, 5);
    const moves = ticks.slice(1).map((events) => ofType(events, "MOVE").map((e) => [e.fromX, e.toX]));
    expect(moves).toEqual([[[1, 2]], [[2, 3]], [[3, 4]], [[4, 5]]]);
  });

  it("bloque une particule au bout du tapis et émet BLOCKED à chaque tick", () => {
    const sim = new Simulation(sourceAt(16));
    placeRow(sim, "belt", 1, 2, 1);
    const ticks = run(sim, 5);
    expect(ticks.slice(2).map((events) => ofType(events, "BLOCKED").map((e) => [e.x, e.y]))).toEqual([
      [[2, 1]],
      [[2, 1]],
      [[2, 1]],
    ]);
  });

  it("fait avancer une file pleine d'un bloc, sans trou (résolution aval → amont)", () => {
    const sim = new Simulation(sourceAt(1));
    placeRow(sim, "belt", 1, 7, 1);
    const ticks = run(sim, 7);
    expect(ticks.flat().filter((e) => e.type === "BLOCKED")).toEqual([]);
    expect(ofType(ticks[6] ?? [], "MOVE")).toHaveLength(6);
  });

  it("refuse une particule qui arrive par sa sortie (face-à-face)", () => {
    const sim = new Simulation(sourceAt());
    sim.place("belt", 1, 1, "LEFT");
    const [tick0] = run(sim, 1);
    expect(ofType(tick0 ?? [], "BLOCKED")).toHaveLength(1);
  });

  it("ne perd ni ne duplique aucune particule lors d'une fusion de deux lignes", () => {
    const level = makeSetup({
      sources: [
        { x: 0, y: 0, dir: "RIGHT", interval: 1, degree: 0, shape: "circle" },
        { x: 0, y: 2, dir: "RIGHT", interval: 1, degree: 1, shape: "circle" },
      ],
    });
    const sim = new Simulation(level);
    sim.place("belt", 1, 0, "DOWN");
    sim.place("belt", 1, 2, "UP");
    placeRow(sim, "belt", 1, 4, 1);
    const events = run(sim, 20).flat();
    const spawned = new Set(ofType(events, "SPAWN").map((e) => e.token.id));
    const onGrid = sim.world.items.filter((slot) => slot !== null).map((slot) => slot.token.id);
    expect(new Set(onGrid).size).toBe(onGrid.length);
    expect(onGrid.length).toBe(spawned.size);
  });
});
