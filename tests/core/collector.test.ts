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

describe("Collecteur sur les temps forts (beatPeriod)", () => {
  /** Source (0, 1) → `belts` tapis → Collecteur ; un Do toutes les 8 ticks. */
  const sim = (belts: number) => {
    const s = new Simulation(
      makeLevel({
        sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 8, degree: 0, timbre: "pluck" }],
        collectors: [{ x: belts + 1, y: 1, expectedNote: 0, beatPeriod: 4, target: 3 }],
      }),
    );
    for (let x = 1; x <= belts; x++) s.place("belt", x, 1, "RIGHT");
    return s;
  };

  it("valide une note collectée à un tick multiple de beatPeriod", () => {
    const ticks = run(sim(4), 21);
    const collected = ticks.flatMap((events, t) => ofType(events, "COLLECT_SUCCESS").map((e) => [t, e.progress]));
    expect(collected).toEqual([
      [4, 1],
      [12, 2],
      [20, 3],
    ]);
  });

  it("rejette la bonne note hors du temps (COLLECT_FAIL)", () => {
    const events = run(sim(3), 21).flat();
    expect(ofType(events, "COLLECT_SUCCESS")).toEqual([]);
    expect(ofType(events, "COLLECT_FAIL")).toHaveLength(3);
  });
});

describe("Source à l'octave supérieure (octaveOffset)", () => {
  it("émet ses particules à l'octave configurée (0 par défaut)", () => {
    const level = makeLevel({
      sources: [
        { x: 0, y: 0, dir: "RIGHT", interval: 4, degree: 0, octaveOffset: 1, timbre: "sine" },
        { x: 0, y: 2, dir: "RIGHT", interval: 4, degree: 0, timbre: "sine" },
      ],
    });
    const s = new Simulation(level);
    s.place("belt", 1, 0, "RIGHT");
    s.place("belt", 1, 2, "RIGHT");
    const spawns = ofType(run(s, 1).flat(), "SPAWN");
    expect(spawns.map((e) => [e.y, e.token.octaveOffset])).toEqual([
      [0, 1],
      [2, 0],
    ]);
  });
});

describe("Collecteur à échos exigés (minEchoes)", () => {
  /** Source → Boucleur (2 passages) ; l'originale entre par la gauche, sa copie par le bas. */
  const sim = (minEchoes: number) => {
    const s = new Simulation(
      makeLevel({
        sources: [{ x: 0, y: 1, dir: "RIGHT", interval: 8, degree: 0, timbre: "sine" }],
        collectors: [{ x: 3, y: 1, expectedNote: 0, target: 2, minEchoes }],
        loopCycles: 2,
      }),
    );
    s.place("looper", 1, 1, "RIGHT");
    s.place("belt", 2, 1, "RIGHT");
    s.place("belt", 1, 2, "RIGHT");
    s.place("belt", 2, 2, "RIGHT");
    s.place("belt", 3, 2, "UP");
    return s;
  };

  it("compte les échos parmi les `target` dernières notes seulement", () => {
    const s = sim(2);
    expect(ofType(run(s, 40).flat(), "COLLECT_SUCCESS").map((e) => e.echoes)).toEqual([0, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
    expect(s.completed).toBe(false);
  });

  it("gagne quand les deux jauges sont pleines, et reset vide celle des échos", () => {
    const s = sim(1);
    run(s, 8);
    expect(s.completed).toBe(true);
    s.reset();
    expect(s.world.machines.find((m) => m?.kind === "collector")).toMatchObject({ progress: 0, recentEchoes: [] });
  });

  it("une mauvaise note remet aussi les échos à 0", () => {
    const s = sim(2);
    run(s, 8);
    s.remove(2, 1);
    s.place("transposer", 2, 1, "RIGHT");
    const events = run(s, 8).flat();
    expect(ofType(events, "COLLECT_FAIL")).toHaveLength(1);
    expect(ofType(events, "COLLECT_SUCCESS").map((e) => [e.progress, e.echoes])).toEqual([[1, 1]]);
  });
});
