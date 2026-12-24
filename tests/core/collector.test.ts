import { describe, expect, it } from "vitest";
import { Simulation, type SourceSpec } from "../../src/core";
import { asNote, makeSetup, ofType, run, testLevel } from "./helpers";

const CIRCLE_DO: SourceSpec = { x: 0, y: 1, dir: "RIGHT", interval: 2, shape: "circle" };

/** Source (0, 1) → tapis (1, 1) → Collecteur (2, 1). */
function deliverySim(source: SourceSpec, levels = [testLevel({ target: 3 })]): Simulation {
  const sim = new Simulation(makeSetup({ sources: [source], collectors: [{ x: 2, y: 1 }], levels }));
  sim.place("belt", 1, 1, "RIGHT");
  return sim;
}

describe("Collecteur et bloc central", () => {
  it("livre chaque particule au bloc (COLLECT) et compte celles qui répondent à la demande", () => {
    const sim = deliverySim(CIRCLE_DO);
    const events = run(sim, 6).flat();
    expect(ofType(events, "COLLECT").map((e) => [e.x, e.y, e.token.id])).toEqual([
      [2, 1, "n0"],
      [2, 1, "n1"],
      [2, 1, "n2"],
    ]);
    expect(ofType(events, "GOAL_PROGRESS").map((e) => [e.levelId, e.progress, e.target])).toEqual([
      ["test", 1, 3],
      ["test", 2, 3],
      ["test", 3, 3],
    ]);
  });

  it("ne compte ni une mauvaise forme ni une mauvaise note, sans pénalité", () => {
    for (const source of [
      { ...CIRCLE_DO, shape: "square" as const },
      { ...CIRCLE_DO, degree: 2 },
    ]) {
      const sim = deliverySim(source);
      const events = run(sim, 6).flat();
      expect(ofType(events, "COLLECT")).toHaveLength(3);
      expect(ofType(events, "GOAL_PROGRESS")).toEqual([]);
      expect(sim.world.progress).toBe(0);
    }
  });

  it("une mauvaise livraison n'efface pas la progression", () => {
    const sim = new Simulation(
      makeSetup({
        sources: [CIRCLE_DO, { x: 0, y: 2, dir: "RIGHT", interval: 2, shape: "triangle" }],
        collectors: [{ x: 2, y: 1 }],
        levels: [testLevel({ target: 10 })],
      }),
    );
    sim.place("belt", 1, 1, "RIGHT");
    sim.place("belt", 1, 2, "UP");
    run(sim, 12);
    expect(sim.world.progress).toBeGreaterThanOrEqual(3);
  });

  it("absorbe par n'importe quel côté", () => {
    const sim = new Simulation(
      makeSetup({ sources: [{ x: 3, y: 0, dir: "DOWN", interval: 16, shape: "circle" }], collectors: [{ x: 3, y: 2 }] }),
    );
    sim.place("belt", 3, 1, "DOWN");
    expect(ofType(run(sim, 2).flat(), "COLLECT").map((e) => [e.x, e.y])).toEqual([[3, 2]]);
  });

  it("accepte une note parmi un ensemble (acceptedNotes)", () => {
    const level = testLevel({ acceptedNotes: [1, 2, 3], target: 5 });
    for (const degree of [1, 3]) {
      const sim = deliverySim({ ...CIRCLE_DO, degree }, [level]);
      expect(ofType(run(sim, 4).flat(), "GOAL_PROGRESS").map((e) => e.progress)).toEqual([1, 2]);
    }
    expect(ofType(run(deliverySim({ ...CIRCLE_DO, degree: 4 }, [level]), 4).flat(), "GOAL_PROGRESS")).toEqual([]);
  });
});

describe("Progression des niveaux dans un monde persistant", () => {
  const levels = [testLevel({ id: "a", target: 2 }), testLevel({ id: "b", target: 1, tools: ["belt"] })];

  it("enchaîne le niveau suivant sans recréer le monde", () => {
    const sim = deliverySim(CIRCLE_DO, levels);
    const machines = [...sim.world.machines];
    const ticks = run(sim, 4);
    expect(ofType(ticks[3] ?? [], "LEVEL_COMPLETE")).toEqual([{ type: "LEVEL_COMPLETE", levelId: "a", nextLevelId: "b" }]);
    expect(sim.level?.id).toBe("b");
    expect(sim.world.progress).toBe(0);
    expect(sim.world.machines).toEqual(machines);
    expect(sim.place("transposer", 4, 0, "RIGHT").ok).toBe(false);
  });

  it("après le dernier niveau : écoute libre, les livraisons continuent sans compter", () => {
    const sim = deliverySim(CIRCLE_DO, levels);
    const events = run(sim, 12).flat();
    expect(ofType(events, "LEVEL_COMPLETE")).toEqual([
      { type: "LEVEL_COMPLETE", levelId: "a", nextLevelId: "b" },
      { type: "LEVEL_COMPLETE", levelId: "b" },
    ]);
    expect(sim.completed).toBe(true);
    expect(sim.level).toBeNull();
    expect(ofType(events, "COLLECT")).toHaveLength(6);
    expect(ofType(events, "GOAL_PROGRESS")).toHaveLength(3);
  });

  it("Stop (reset) garde la progression et le niveau en cours", () => {
    const sim = deliverySim(CIRCLE_DO, levels);
    run(sim, 5);
    sim.reset();
    expect(sim.level?.id).toBe("b");
    expect(sim.world.items.every((slot) => slot === null)).toBe(true);
  });
});

describe("Source à l'octave supérieure (octaveOffset)", () => {
  it("émet ses particules à l'octave configurée (0 par défaut)", () => {
    const s = new Simulation(
      makeSetup({
        sources: [
          { x: 0, y: 0, dir: "RIGHT", interval: 4, octaveOffset: 1, shape: "circle" },
          { x: 0, y: 2, dir: "RIGHT", interval: 4, shape: "circle" },
        ],
      }),
    );
    s.place("belt", 1, 0, "RIGHT");
    s.place("belt", 1, 2, "RIGHT");
    const spawns = ofType(run(s, 1).flat(), "SPAWN");
    expect(spawns.map((e) => [e.y, asNote(e.token).octaveOffset])).toEqual([
      [0, 1],
      [2, 0],
    ]);
  });
});
