import { describe, expect, it } from "vitest";
import { echoDirection, Simulation } from "../../src/core";
import { makeLevel, ofType, placeRow, run } from "./helpers";

/** Source en (0, 1) vers la droite (un Do toutes les 16 ticks), Boucleur en (1, 1) orienté à droite. */
function looperSim(overrides: Parameters<typeof makeLevel>[0] = {}): Simulation {
  const sim = new Simulation(
    makeLevel({ sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 16, degree: 0, timbre: "sine" }], ...overrides }),
  );
  const placed = sim.place("looper", 1, 1, "RIGHT");
  if (!placed.ok) throw new Error(placed.reason);
  return sim;
}

describe("Boucleur", () => {
  it("envoie son écho sur sa droite", () => {
    expect(echoDirection("RIGHT")).toBe("DOWN");
    expect(echoDirection("UP")).toBe("RIGHT");
  });

  it("au tick suivant l'entrée, l'originale sort devant et une copie (echo + 1) sort à droite", () => {
    const sim = looperSim();
    placeRow(sim, "belt", 2, 7, 1);
    sim.place("belt", 1, 2, "RIGHT");
    const [first, second] = run(sim, 2);
    expect(ofType(first ?? [], "ECHO")).toEqual([]);
    expect(ofType(second ?? [], "ECHO")).toEqual([
      { type: "ECHO", x: 1, y: 1, token: { id: "n1", degree: 0, octaveOffset: 0, timbre: "sine", echo: 1 } },
    ]);
    const moves = ofType(second ?? [], "MOVE").map((e) => [e.token.id, e.toX, e.toY]);
    expect(moves).toEqual([
      ["n0", 2, 1],
      ["n1", 1, 2],
    ]);
  });

  it("émet ECHO juste avant le MOVE de la copie", () => {
    const sim = looperSim();
    placeRow(sim, "belt", 2, 7, 1);
    sim.place("belt", 1, 2, "RIGHT");
    const types = (run(sim, 2)[1] ?? []).map((e) => e.type);
    expect(types.lastIndexOf("MOVE") - 1).toBe(types.indexOf("ECHO"));
  });

  it("au dernier passage, la particule sort sans copie", () => {
    const sim = looperSim({ loopCycles: 1 });
    placeRow(sim, "belt", 2, 7, 1);
    const events = run(sim, 4).flat();
    expect(ofType(events, "ECHO")).toEqual([]);
    expect(ofType(events, "BLOCKED")).toEqual([]);
    expect(ofType(events, "MOVE").map((e) => [e.toX, e.toY])).toContainEqual([2, 1]);
  });

  it("sorties atomiques : si l'écho n'a pas de place, rien ne sort (BLOCKED)", () => {
    const sim = looperSim();
    placeRow(sim, "belt", 2, 7, 1); // pas de tapis sous le Boucleur
    const blocked = run(sim, 3).flat();
    expect(ofType(blocked, "ECHO")).toEqual([]);
    expect(ofType(blocked, "MOVE")).toEqual([]);
    expect(ofType(blocked, "BLOCKED").map((e) => [e.x, e.y, e.token.id])).toEqual([
      [1, 1, "n0"],
      [1, 1, "n0"],
    ]);

    sim.place("belt", 1, 2, "RIGHT");
    const freed = run(sim, 1).flat();
    expect(ofType(freed, "MOVE").map((e) => e.token.id)).toEqual(["n0", "n1"]);
  });

  it("sorties atomiques : si l'avant est bloqué, l'écho ne part pas seul", () => {
    const sim = looperSim();
    sim.place("belt", 1, 2, "RIGHT");
    const events = run(sim, 3).flat();
    expect(ofType(events, "ECHO")).toEqual([]);
    expect(ofType(events, "BLOCKED").every((e) => e.x === 1 && e.y === 1)).toBe(true);
  });

  it("n'accepte une particule que par l'arrière", () => {
    const sim = new Simulation(makeLevel({ sources: [{ x: 1, y: 0, dir: "DOWN", interval: 4, degree: 0, timbre: "sine" }] }));
    sim.place("looper", 1, 1, "RIGHT");
    const events = run(sim, 1).flat();
    expect(ofType(events, "SPAWN")).toEqual([]);
    expect(ofType(events, "BLOCKED").map((e) => [e.x, e.y])).toEqual([[1, 0]]);
  });

  it("traite un Accord comme une particule ordinaire", () => {
    const sim = new Simulation(
      makeLevel({
        sources: [
          { x: 2, y: 0, dir: "DOWN", interval: 16, degree: 0, timbre: "sine" },
          { x: 2, y: 2, dir: "UP", interval: 16, degree: 2, timbre: "sine" },
        ],
      }),
    );
    sim.place("merger", 2, 1, "RIGHT");
    sim.place("looper", 3, 1, "RIGHT");
    sim.place("belt", 3, 2, "RIGHT");
    placeRow(sim, "belt", 4, 7, 1);
    const echoes = ofType(run(sim, 3).flat(), "ECHO");
    expect(echoes.map((e) => [e.token.chordDegrees, e.token.echo])).toEqual([[[0, 2], 1]]);
  });

  it("une boucle refermée produit loopCycles notes par particule, de plus en plus aiguës", () => {
    // Source (0, 1) → Jonction (1, 1) → Transpositeur (2, 1) → Boucleur (6, 1) → Collecteur (7, 1) ;
    // écho vers le bas, retour par la ligne 2 et remontée dans la Jonction.
    const sim = new Simulation(
      makeLevel({
        sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 64, degree: 0, timbre: "sine" }],
        collectors: [{ x: 7, y: 1, acceptedNotes: [1, 2, 3], target: 3 }],
        loopCycles: 3,
      }),
    );
    sim.place("belt", 1, 1, "RIGHT");
    sim.place("transposer", 2, 1, "RIGHT");
    placeRow(sim, "belt", 3, 5, 1);
    sim.place("looper", 6, 1, "RIGHT");
    placeRow(sim, "belt", 2, 6, 2, "LEFT");
    sim.place("belt", 1, 2, "UP");
    const events = run(sim, 40).flat();
    const collected = ofType(events, "COLLECT_SUCCESS");
    expect(collected.map((e) => [e.token.degree, e.token.echo ?? 0])).toEqual([
      [1, 0],
      [2, 1],
      [3, 2],
    ]);
    expect(ofType(events, "ECHO").map((e) => e.token.echo)).toEqual([1, 2]);
  });
});
