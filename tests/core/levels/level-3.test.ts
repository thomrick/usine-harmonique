import { describe, expect, it } from "vitest";
import { LEVEL_3, Simulation, type Direction, type PlaceableKind } from "../../../src/core";
import { ofType, run } from "../helpers";

function put(sim: Simulation, kind: PlaceableKind, x: number, y: number, dir: Direction): void {
  const result = sim.place(kind, x, y, dir);
  if (!result.ok) throw new Error(result.reason);
}

interface Branch {
  /** Ligne de la partie horizontale (haut : 1 = court, 0 = long ; bas : 5 = court, 6 = long). */
  readonly row: number;
  /** Abscisses (3 à 8) des Transpositeurs sur la ligne. */
  readonly transposers: readonly number[];
}

/**
 * Losange du Niveau 3 : Diviseur (2, 3) → branche haute (entrée gauche du Fusionneur, par le haut)
 * et branche basse (entrée droite, par le bas) → Fusionneur (9, 3) → Collecteur (10, 3).
 * Branche courte : 10 cases ; branche longue : 12 cases.
 */
function buildLevel3(sim: Simulation, top: Branch, bottom: Branch): void {
  put(sim, "splitter", 2, 3, "RIGHT");
  put(sim, "merger", 9, 3, "RIGHT");
  for (let y = 2; y > top.row; y--) put(sim, "belt", 2, y, "UP");
  for (let y = 4; y < bottom.row; y++) put(sim, "belt", 2, y, "DOWN");
  for (const [branch, vertical] of [
    [top, "DOWN"],
    [bottom, "UP"],
  ] as const) {
    put(sim, "belt", 2, branch.row, "RIGHT");
    for (let x = 3; x <= 8; x++) put(sim, branch.transposers.includes(x) ? "transposer" : "belt", x, branch.row, "RIGHT");
    const step = vertical === "DOWN" ? 1 : -1;
    for (let y = branch.row; y !== 3; y += step) put(sim, "belt", 9, y, vertical);
  }
}

const SHORT_TOP: Branch = { row: 1, transposers: [] };
const SHORT_BOTTOM: Branch = { row: 5, transposers: [] };

/** Tick de victoire de la solution de référence (57 ticks joués, ≈ 8,1 s à 105 BPM). */
const WIN_TICK = 56;

function ticksToWin(sim: Simulation, limit: number): number | null {
  for (let i = 0; i < limit; i++) {
    sim.step(sim.tick + 1);
    if (sim.completed) return sim.tick;
  }
  return null;
}

describe("Niveau 3 « L'Accord Parfait » — solution de référence", () => {
  it("est configuré comme dans docs/04-levels-progression.md", () => {
    expect(LEVEL_3).toMatchObject({ width: 12, height: 8, bpm: 105 });
    expect(LEVEL_3.scale.root).toBe("C4");
    expect(LEVEL_3.tools).toEqual(["belt", "transposer", "splitter", "merger"]);
    expect(LEVEL_3.sources).toEqual([expect.objectContaining({ interval: 4, degree: 0 })]);
    expect(LEVEL_3.collectors).toEqual([expect.objectContaining({ expectedChord: [0, 2], target: 6 })]);
  });

  it("gagne avec les Transpositeurs sur la branche haute, 2 cases plus longue, sans aucune dissonance", () => {
    const sim = new Simulation(LEVEL_3);
    buildLevel3(sim, { row: 0, transposers: [4, 6] }, SHORT_BOTTOM);
    expect(ticksToWin(sim, 300)).toBe(WIN_TICK);
    sim.reset();
    const events = run(sim, WIN_TICK + 1).flat();
    expect(ofType(events, "FUSE")).toHaveLength(6);
    expect(ofType(events, "COLLECT_SUCCESS").map((e) => e.token.chordDegrees)).toEqual(Array(6).fill([0, 2]));
    for (const type of ["FUSE_FAIL", "COLLECT_FAIL", "BLOCKED", "FUSE_OFFSET"] as const) {
      expect(ofType(events, type)).toEqual([]);
    }
  });

  it("gagne aussi avec les Transpositeurs en bas, branche basse plus longue : un seul FUSE_FAIL au démarrage", () => {
    const sim = new Simulation(LEVEL_3);
    buildLevel3(sim, SHORT_TOP, { row: 6, transposers: [4, 6] });
    const win = ticksToWin(sim, 300);
    expect(win).not.toBeNull();
    sim.reset();
    const events = run(sim, (win ?? 0) + 1).flat();
    expect(ofType(events, "FUSE_FAIL").map((e) => e.token.id)).toEqual(["n0"]);
    expect(ofType(events, "COLLECT_FAIL")).toEqual([]);
  });

  it("contre-exemple : branches de même longueur → FUSE_FAIL à chaque paire, et « +2 » sur la branche haute", () => {
    const sim = new Simulation(LEVEL_3);
    buildLevel3(sim, { row: 1, transposers: [4, 6] }, SHORT_BOTTOM);
    const events = run(sim, 200).flat();
    expect(ofType(events, "FUSE")).toEqual([]);
    expect(ofType(events, "FUSE_FAIL").length).toBeGreaterThan(20);
    const offsets = ofType(events, "FUSE_OFFSET");
    expect(offsets.length).toBeGreaterThan(5);
    expect(offsets.every((e) => e.side === "LEFT" && e.ticks === 2)).toBe(true);
    expect(sim.completed).toBe(false);
  });

  it("contre-exemple : Transpositeurs en bas et branches égales → « +2 » sur la branche basse", () => {
    const sim = new Simulation(LEVEL_3);
    buildLevel3(sim, SHORT_TOP, { row: 5, transposers: [4, 6] });
    const events = run(sim, 200).flat();
    expect(ofType(events, "FUSE")).toEqual([]);
    const offsets = ofType(events, "FUSE_OFFSET");
    expect(offsets.length).toBeGreaterThan(5);
    expect(offsets.every((e) => e.side === "RIGHT" && e.ticks === 2)).toBe(true);
  });
});
