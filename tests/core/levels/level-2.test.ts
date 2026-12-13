import { describe, expect, it } from "vitest";
import { LEVEL_2, Simulation, type Direction, type PlaceableKind } from "../../../src/core";
import { ofType, run } from "../helpers";

function put(sim: Simulation, kind: PlaceableKind, x: number, y: number, dir: Direction): void {
  const result = sim.place(kind, x, y, dir);
  if (!result.ok) throw new Error(result.reason);
}

/**
 * Deux branches depuis la Source (1, 3) : la voix haute rejoint le collecteur Do (10, 1),
 * la voix basse le collecteur Mi (10, 6). `upper` / `lower` : abscisses des Transpositeurs
 * sur les lignes y = 1 et y = 6 (de x = 3 à x = 9).
 */
function buildLevel2(sim: Simulation, opts: { splitter: boolean; upper: readonly number[]; lower: readonly number[] }): void {
  if (opts.splitter) put(sim, "splitter", 2, 3, "RIGHT");
  else put(sim, "belt", 2, 3, "UP");
  put(sim, "belt", 2, 2, "UP");
  put(sim, "belt", 2, 1, "RIGHT");
  put(sim, "belt", 2, 4, "DOWN");
  put(sim, "belt", 2, 5, "DOWN");
  put(sim, "belt", 2, 6, "RIGHT");
  for (let x = 3; x <= 9; x++) {
    put(sim, opts.upper.includes(x) ? "transposer" : "belt", x, 1, "RIGHT");
    put(sim, opts.lower.includes(x) ? "transposer" : "belt", x, 6, "RIGHT");
  }
}

/** Premier tick (0-indexé) où le niveau est gagné, ou null. */
function ticksToWin(sim: Simulation, limit: number): number | null {
  for (let i = 0; i < limit; i++) {
    sim.step(sim.tick + 1);
    if (sim.completed) return sim.tick;
  }
  return null;
}

/** Tick de victoire de la solution de référence (37 ticks joués, ≈ 4,8 s à 115 BPM). */
const WIN_TICK = 36;
const REFERENCE = { splitter: true, upper: [4], lower: [4, 6, 8] } as const;

describe("Niveau 2 « Contrepoint » — solution de référence", () => {
  it("est configuré comme dans docs/04-levels-progression.md", () => {
    expect(LEVEL_2).toMatchObject({ width: 12, height: 8, bpm: 115 });
    expect(LEVEL_2.scale.noteNames).toEqual(["La", "Do", "Ré", "Mi", "Sol"]);
    expect(LEVEL_2.scale.root).toBe("A3");
    expect(LEVEL_2.tools).toContain("splitter");
    expect(LEVEL_2.sources).toEqual([expect.objectContaining({ interval: 2, degree: 0 })]);
    expect(LEVEL_2.collectors.map((c) => [c.expectedDegree, c.target])).toEqual([
      [1, 6],
      [3, 6],
    ]);
  });

  it("gagne avec 1 Diviseur, 1 Transpositeur en haut et 3 en bas, sans aucune fausse note", () => {
    const sim = new Simulation(LEVEL_2);
    buildLevel2(sim, REFERENCE);
    const win = ticksToWin(sim, 200);
    expect(win).toBe(WIN_TICK);
    sim.reset();
    const events = run(sim, WIN_TICK + 1).flat();
    expect(ofType(events, "COLLECT_FAIL")).toEqual([]);
    expect(ofType(events, "BLOCKED")).toEqual([]);
  });

  it("fait dialoguer les deux voix : Do - Mi - Do - Mi…", () => {
    const sim = new Simulation(LEVEL_2);
    buildLevel2(sim, REFERENCE);
    const notes = ofType(run(sim, WIN_TICK + 1).flat(), "COLLECT_SUCCESS").map(
      (e) => LEVEL_2.scale.noteNames[e.token.degree],
    );
    // La voix basse, plus longue, entre une note après la voix haute ; ensuite les voix alternent.
    expect(notes[0]).toBe("Do");
    expect(notes.slice(1)).toEqual(Array.from({ length: 6 }, () => ["Do", "Mi"]).flat());
  });

  it("contre-exemple : sans Diviseur, une seule voix — le collecteur Mi reste vide", () => {
    const sim = new Simulation(LEVEL_2);
    buildLevel2(sim, { ...REFERENCE, splitter: false });
    expect(ticksToWin(sim, 400)).toBeNull();
    const mi = sim.world.machines.find((m) => m?.kind === "collector" && m.expectedDegree === 3);
    expect(mi).toMatchObject({ progress: 0, completed: false });
  });

  it("contre-exemple : branches inversées — chaque collecteur reçoit la mauvaise note", () => {
    const sim = new Simulation(LEVEL_2);
    buildLevel2(sim, { splitter: true, upper: [4, 6, 8], lower: [4] });
    const events = run(sim, 200).flat();
    expect(ofType(events, "COLLECT_SUCCESS")).toEqual([]);
    expect(ofType(events, "COLLECT_FAIL").length).toBeGreaterThan(0);
    expect(sim.completed).toBe(false);
  });
});
