import { describe, expect, it } from "vitest";
import { LEVEL_1, Simulation } from "../../src/core";
import { buildLevel1, makeLevel, ofType, run } from "./helpers";

describe("Collecteur (Niveau 1)", () => {
  it("rejette un Do arrivé directement par les tapis (COLLECT_FAIL)", () => {
    const sim = new Simulation(LEVEL_1);
    buildLevel1(sim, []);
    const ticks = run(sim, 7);
    expect(ofType(ticks[6] ?? [], "COLLECT_FAIL")).toEqual([
      { type: "COLLECT_FAIL", x: 8, y: 2, token: { id: "n0", degree: 0, octaveOffset: 0, timbre: "sine" } },
    ]);
  });

  it("valide les Mi produits par deux transpositeurs et gagne à 8/8", () => {
    const sim = new Simulation(LEVEL_1);
    buildLevel1(sim, [3, 5]);
    const events = run(sim, 37).flat();
    const successes = ofType(events, "COLLECT_SUCCESS");
    expect(successes.map((e) => e.progress)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(successes.every((e) => e.token.degree === 2 && e.target === 8)).toBe(true);
    expect(ofType(events, "COLLECT_FAIL")).toEqual([]);
    expect(sim.completed).toBe(true);
  });

  it("n'est pas gagné avant la 8e particule valide", () => {
    const sim = new Simulation(LEVEL_1);
    buildLevel1(sim, [3, 5]);
    run(sim, 36);
    expect(sim.completed).toBe(false);
  });

  it("remet la jauge à 0 sur une mauvaise note", () => {
    const sim = new Simulation(LEVEL_1);
    buildLevel1(sim, [3, 5]);
    const collector = () => sim.world.machines.find((m) => m?.kind === "collector");
    run(sim, 13);
    expect(collector()?.kind === "collector" && collector()?.progress).toBe(2);
    sim.remove(5, 2);
    sim.place("belt", 5, 2, "RIGHT");
    const events = run(sim, 20).flat();
    const collects = events.filter((e) => e.type === "COLLECT_SUCCESS" || e.type === "COLLECT_FAIL");
    expect(collects[0]?.type).toBe("COLLECT_FAIL");
    expect(collector()?.kind === "collector" && collector()?.progress).toBe(0);
  });

  it("absorbe par n'importe quel côté", () => {
    const level = makeLevel({
      sources: [{ x: 3, y: 0, dir: "DOWN", interval: 16, degree: 0, timbre: "sine" }],
      collectors: [{ x: 3, y: 2, expectedNote: 0, target: 1 }],
    });
    const sim = new Simulation(level);
    sim.place("belt", 3, 1, "DOWN");
    const events = run(sim, 2).flat();
    expect(ofType(events, "COLLECT_SUCCESS").map((e) => [e.x, e.y, e.progress])).toEqual([[3, 2, 1]]);
  });
});

describe("Collecteur à ensemble de notes (acceptedNotes)", () => {
  const sim = (degree: number) => {
    const s = new Simulation(
      makeLevel({
        sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 2, degree, timbre: "sine" }],
        collectors: [{ x: 2, y: 1, acceptedNotes: [1, 2, 3], target: 2 }],
      }),
    );
    s.place("belt", 1, 1, "RIGHT");
    return s;
  };

  it("accepte n'importe quelle note de l'ensemble", () => {
    for (const degree of [1, 2, 3]) {
      const s = sim(degree);
      expect(ofType(run(s, 4).flat(), "COLLECT_SUCCESS").map((e) => e.progress)).toEqual([1, 2]);
      expect(s.completed).toBe(true);
    }
  });

  it("rejette une note hors de l'ensemble (COLLECT_FAIL)", () => {
    for (const degree of [0, 4]) {
      const events = run(sim(degree), 4).flat();
      expect(ofType(events, "COLLECT_SUCCESS")).toEqual([]);
      expect(ofType(events, "COLLECT_FAIL")).toHaveLength(2);
    }
  });
});
