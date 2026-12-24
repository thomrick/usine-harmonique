import { describe, expect, it } from "vitest";
import { Simulation } from "../../src/core";
import { asNote, makeSetup, ofType, run } from "./helpers";

const level = makeSetup({ sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 16, degree: 0, shape: "circle" }] });

describe("Transpositeur", () => {
  it("transpose de +1 degré au tick suivant l'entrée, puis expulse au tick d'après", () => {
    const sim = new Simulation(level);
    sim.place("transposer", 1, 1, "RIGHT");
    sim.place("belt", 2, 1, "RIGHT");
    const [t0, t1, t2] = run(sim, 3);

    expect(ofType(t0 ?? [], "SPAWN").map((e) => [e.x, e.y])).toEqual([[1, 1]]);
    expect(ofType(t1 ?? [], "TRANSPOSE")).toEqual([
      { type: "TRANSPOSE", x: 1, y: 1, token: { id: "n0", degree: 1, octaveOffset: 0, shape: "circle" } },
    ]);
    expect(ofType(t1 ?? [], "MOVE")).toEqual([]);
    expect(ofType(t2 ?? [], "MOVE").map((e) => [e.fromX, e.toX, asNote(e.token).degree])).toEqual([[1, 2, 1]]);
  });

  it("espace de 2 ticks les notes de deux transpositeurs consécutifs", () => {
    const sim = new Simulation(level);
    sim.place("transposer", 1, 1, "RIGHT");
    sim.place("transposer", 2, 1, "RIGHT");
    const transposes = run(sim, 5).flatMap((events, tick) =>
      ofType(events, "TRANSPOSE").map((e) => [tick, asNote(e.token).degree]),
    );
    expect(transposes).toEqual([
      [1, 1],
      [3, 2],
    ]);
  });

  it("n'accepte une particule que par l'arrière", () => {
    const sim = new Simulation(level);
    sim.place("transposer", 1, 1, "UP");
    const [t0] = run(sim, 1);
    expect(ofType(t0 ?? [], "BLOCKED").map((e) => [e.x, e.y])).toEqual([[0, 1]]);
  });

  it("émet BLOCKED si sa sortie est bloquée après traitement", () => {
    const sim = new Simulation(level);
    sim.place("transposer", 1, 1, "RIGHT");
    const ticks = run(sim, 3);
    expect(ofType(ticks[2] ?? [], "BLOCKED").map((e) => [e.x, e.y, asNote(e.token).degree])).toEqual([[1, 1, 1]]);
  });
});
