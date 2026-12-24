import { describe, expect, it } from "vitest";
import { Simulation, type SourceSpec, type Vec2 } from "../../src/core";
import { asNote, makeSetup, ofType, placeRow, run, testLevel } from "./helpers";

/**
 * Fusionneur en (6, 1) orienté à droite, Collecteur en (7, 1).
 * Entrée gauche : ligne y = 0 (Source en x = 0, arrivée au tick 6).
 * Entrée droite : ligne y = 2 (Source en x = `rightX`, arrivée au tick 6 − rightX).
 */
function mergerSim(opts: {
  rightX?: number;
  leftDegree?: number;
  rightDegree?: number;
  leftInterval?: number;
  collector?: Vec2 | null;
  expectNote?: boolean;
}): Simulation {
  const rightX = opts.rightX ?? 0;
  const sources: SourceSpec[] = [
    { x: 0, y: 0, dir: "RIGHT", interval: opts.leftInterval ?? 16, degree: opts.leftDegree ?? 0, shape: "circle" },
    { x: rightX, y: 2, dir: "RIGHT", interval: 16, degree: opts.rightDegree ?? 2, shape: "square" },
  ];
  const collector = opts.collector === undefined ? { x: 7, y: 1 } : opts.collector;
  const level = opts.expectNote ? testLevel({ expectedNote: 0 }) : testLevel({ expectedChord: [0, 2] });
  const sim = new Simulation(makeSetup({ sources, collectors: collector ? [collector] : [], levels: [level] }));
  placeRow(sim, "belt", 1, 5, 0);
  placeRow(sim, "belt", rightX + 1, 5, 2);
  sim.place("belt", 6, 0, "DOWN");
  sim.place("belt", 6, 2, "UP");
  const placed = sim.place("merger", 6, 1, "RIGHT");
  if (!placed.ok) throw new Error(placed.reason);
  return sim;
}

const at = (ticks: ReturnType<typeof run>, tick: number) => ticks[tick] ?? [];

describe("Fusionneur", () => {
  it("fusionne deux particules arrivées sur le même tick en un Accord trié", () => {
    const sim = mergerSim({ leftDegree: 2, rightDegree: 0 });
    const ticks = run(sim, 8);
    const [fuse] = ofType(at(ticks, 6), "FUSE");
    expect(fuse).toMatchObject({ x: 6, y: 1 });
    expect(fuse?.token).toMatchObject({ degree: 0, octaveOffset: 0, shape: "square", chordDegrees: [0, 2] });
    expect(fuse?.token.id).not.toMatch(/^n[01]$/);
    expect(fuse?.inputs.map((t) => t.degree).sort()).toEqual([0, 2]);
  });

  it("fait sortir l'Accord au tick suivant, vers l'avant (collecteur d'Accords)", () => {
    const sim = mergerSim({});
    const ticks = run(sim, 8);
    expect(ofType(at(ticks, 6), "COLLECT")).toEqual([]);
    expect(ofType(at(ticks, 7), "COLLECT").map((e) => asNote(e.token).chordDegrees)).toEqual([[0, 2]]);
    expect(ofType(at(ticks, 7), "GOAL_PROGRESS").map((e) => e.progress)).toEqual([1]);
  });

  it("tolère 1 tick d'écart", () => {
    const sim = mergerSim({ rightX: 1 }); // droite au tick 5, gauche au tick 6
    const ticks = run(sim, 8);
    expect(ofType(at(ticks, 6), "FUSE")).toHaveLength(1);
    expect(ofType(ticks.flat(), "FUSE_FAIL")).toEqual([]);
  });

  it("détruit une particule seule au-delà de la tolérance, avant les déplacements (FUSE_FAIL)", () => {
    const sim = mergerSim({ rightX: 2 }); // droite au tick 4, gauche au tick 6
    const ticks = run(sim, 10);
    expect(ofType(ticks.flat(), "FUSE")).toEqual([]);
    const fails = ticks.flatMap((events, tick) => ofType(events, "FUSE_FAIL").map((e) => [tick, e.token.degree]));
    expect(fails).toEqual([
      [6, 2],
      [8, 0],
    ]);
    const types = at(ticks, 6).map((e) => e.type);
    expect(types.indexOf("FUSE_FAIL")).toBeLessThan(types.indexOf("MOVE"));
  });

  it("n'accepte rien par l'arrière ni par l'avant", () => {
    const sim = new Simulation(makeSetup({ sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 16, degree: 0, shape: "circle" }] }));
    sim.place("belt", 1, 1, "RIGHT");
    sim.place("merger", 2, 1, "RIGHT");
    const events = run(sim, 3).flat();
    expect(ofType(events, "BLOCKED").map((e) => [e.x, e.y])).toEqual([
      [1, 1],
      [1, 1],
    ]);
  });

  it("laisse bloquée derrière une particule dont l'entrée est déjà occupée", () => {
    // Une particule gauche par tick ; la droite (tick 4) a expiré avant l'arrivée de la gauche (tick 6).
    const sim = mergerSim({ rightX: 2, leftInterval: 1 });
    const ticks = run(sim, 9);
    expect(ofType(at(ticks, 7), "BLOCKED").map((e) => [e.x, e.y])).toContainEqual([6, 0]);
  });

  it("n'accepte plus rien tant que l'Accord n'est pas sorti", () => {
    const sim = mergerSim({ collector: null }); // sortie vers une case vide : l'Accord reste
    const ticks = run(sim, 23);
    expect(ofType(ticks.flat(), "FUSE")).toHaveLength(1);
    expect(ofType(at(ticks, 22), "BLOCKED").some((e) => e.x === 6 && e.y === 0)).toBe(true);
    expect(ofType(at(ticks, 22), "BLOCKED").some((e) => e.x === 6 && e.y === 1)).toBe(true);
  });

  it("un Accord ne peut pas entrer dans un Transpositeur", () => {
    const sim = mergerSim({ collector: null });
    sim.place("transposer", 7, 1, "RIGHT");
    const ticks = run(sim, 8);
    expect(ofType(at(ticks, 7), "BLOCKED").map((e) => [e.x, e.y, asNote(e.token).chordDegrees])).toEqual([[6, 1, [0, 2]]]);
  });

  it("un Accord ne répond pas à une demande de note simple", () => {
    const sim = mergerSim({ expectNote: true });
    const events = run(sim, 8).flat();
    expect(ofType(events, "COLLECT")).toHaveLength(1);
    expect(ofType(events, "GOAL_PROGRESS")).toEqual([]);
  });

  it("reset vide les entrées ; supprimer le Fusionneur renvoie les particules en attente", () => {
    const sim = mergerSim({ rightX: 2 });
    run(sim, 5); // la particule droite attend depuis le tick 4
    const merger = sim.world.machines[sim.world.width + 6];
    expect(merger?.kind === "merger" && merger.waiting.RIGHT?.token.degree).toBe(2);
    const removed = sim.remove(6, 1);
    expect(removed.ok && removed.value.removedTokens.map((t) => asNote(t).degree)).toEqual([2]);
    sim.place("merger", 6, 1, "RIGHT");
    run(sim, 1);
    sim.reset();
    const fresh = sim.world.machines[sim.world.width + 6];
    expect(fresh?.kind === "merger" && fresh.waiting).toEqual({ LEFT: null, RIGHT: null });
  });
});
