import { describe, expect, it } from "vitest";
import { LEVEL_4, Simulation, type Direction, type PlaceableKind } from "../../../src/core";
import { ofType, run } from "../helpers";

function put(sim: Simulation, kind: PlaceableKind, x: number, y: number, dir: Direction): void {
  const result = sim.place(kind, x, y, dir);
  if (!result.ok) throw new Error(result.reason);
}

/**
 * Boucle rectangulaire de 2 lignes et de largeur `width` (2 × width cases) :
 * ligne 3 : Jonction (2, 3) → Transpositeur (3, 3) → tapis → Boucleur (width + 1, 3) → tapis → Collecteur (12, 3) ;
 * ligne 4 : écho du Boucleur vers le bas, retour vers la gauche, remontée dans la Jonction par (2, 4).
 * Durée d'un tour : P = 2 × width + 1 ticks (une case par tick, +1 pour le Transpositeur).
 */
function buildLevel4(sim: Simulation, width: number, transposer = true): void {
  const looperX = 2 + width - 1;
  put(sim, "belt", 2, 3, "RIGHT");
  for (let x = 3; x < looperX; x++) put(sim, x === 3 && transposer ? "transposer" : "belt", x, 3, "RIGHT");
  put(sim, "looper", looperX, 3, "RIGHT");
  for (let x = looperX + 1; x < 12; x++) put(sim, "belt", x, 3, "RIGHT");
  for (let x = looperX; x >= 3; x--) put(sim, "belt", x, 4, "LEFT");
  put(sim, "belt", 2, 4, "UP");
}

/** Ligne droite Source → Collecteur avec un seul Transpositeur : des Mi, sans aucun écho. */
function buildStraightLine(sim: Simulation): void {
  for (let x = 2; x < 12; x++) put(sim, x === 3 ? "transposer" : "belt", x, 3, "RIGHT");
}

/** Boucleur non refermé : l'originale et sa copie vont chacune au Collecteur (par la gauche et par le bas). */
function buildOpenLooper(sim: Simulation): void {
  for (let x = 2; x < 12; x++) put(sim, x === 3 ? "transposer" : x === 6 ? "looper" : "belt", x, 3, "RIGHT");
  for (let x = 6; x < 12; x++) put(sim, "belt", x, 4, "RIGHT");
  put(sim, "belt", 12, 4, "UP");
}

/**
 * Boucle « déroulée » : la copie d'un premier Boucleur traverse un second Boucleur.
 * Trois Mi par impulsion (dont 2 échos), qui entrent au Collecteur par la gauche, le bas et la droite.
 */
function buildTwoLoopers(sim: Simulation): void {
  for (let x = 2; x < 12; x++) put(sim, x === 3 ? "transposer" : x === 6 ? "looper" : "belt", x, 3, "RIGHT");
  put(sim, "belt", 6, 4, "RIGHT");
  put(sim, "looper", 7, 4, "RIGHT");
  for (let x = 8; x < 12; x++) put(sim, "belt", x, 4, "RIGHT");
  put(sim, "belt", 12, 4, "UP");
  for (let x = 7; x < 13; x++) put(sim, "belt", x, 5, "RIGHT");
  put(sim, "belt", 13, 5, "UP");
  put(sim, "belt", 13, 4, "UP");
  put(sim, "belt", 13, 3, "LEFT");
}

/** Tick de victoire de la solution de référence (boucle de 10 cases, P = 11 ; 55 ticks ≈ 6,9 s à 120 BPM). */
const WIN_TICK = 54;

function ticksToWin(sim: Simulation, limit: number): number | null {
  for (let i = 0; i < limit; i++) {
    sim.step(sim.tick + 1);
    if (sim.completed) return sim.tick;
  }
  return null;
}

const NOTE_NAMES = LEVEL_4.scale.noteNames;

describe("Niveau 4 « L'Écho Infini » — solution de référence", () => {
  it("est configuré comme dans docs/04-levels-progression.md", () => {
    expect(LEVEL_4).toMatchObject({ width: 14, height: 8, bpm: 120, loopCycles: 3, stableTicks: 16 });
    expect(LEVEL_4.scale).toMatchObject({ root: "D4", intervals: [0, 2, 3, 7, 9] });
    expect(NOTE_NAMES).toEqual(["Ré", "Mi", "Fa", "La", "Si"]);
    expect(LEVEL_4.tools).toEqual(["belt", "transposer", "splitter", "merger", "looper"]);
    expect(LEVEL_4.sources).toEqual([{ x: 1, y: 3, dir: "RIGHT", interval: 8, degree: 0, timbre: "sine" }]);
    expect(LEVEL_4.collectors).toEqual([{ x: 12, y: 3, acceptedNotes: [1, 2, 3], target: 12, minEchoes: 8 }]);
  });

  it("gagne avec une boucle de 10 cases (P = 11) : un canon Mi → Fa → La, sans aucun accroc", () => {
    const sim = new Simulation(LEVEL_4);
    buildLevel4(sim, 5);
    expect(ticksToWin(sim, 300)).toBe(WIN_TICK);
    sim.reset();
    const ticks = run(sim, WIN_TICK + 1);
    const events = ticks.flat();
    const collected = ofType(events, "COLLECT_SUCCESS");
    expect(collected).toHaveLength(14);
    // La jauge de notes est pleine à la 12e, celle des échos (8 sur les 12 dernières) à la 14e.
    expect(collected.slice(11).map((e) => [e.progress, e.echoes])).toEqual([[12, 7], [12, 7], [12, 8]]);
    // Chaque note porte son nombre de passages : Mi (0), Fa (1 écho), La (2 échos).
    expect(collected.every((e) => e.token.degree === (e.token.echo ?? 0) + 1)).toBe(true);
    // Les arpèges de deux impulsions successives se chevauchent : un canon.
    expect(collected.map((e) => NOTE_NAMES[e.token.degree]).join(" ")).toBe("Mi Mi Fa Mi Fa La Mi Fa La Mi Fa La Mi Fa");
    expect(ofType(events, "ECHO").every((e) => e.token.echo === 1 || e.token.echo === 2)).toBe(true);
    for (const type of ["BLOCKED", "COLLECT_FAIL"] as const) expect(ofType(events, type)).toEqual([]);
    expect(ticks.findIndex((tick) => ofType(tick, "LEVEL_COMPLETE").length > 0)).toBe(WIN_TICK);
  });

  it("gagne aussi avec une boucle de 12 cases (P = 13), toujours sans accroc", () => {
    const sim = new Simulation(LEVEL_4);
    buildLevel4(sim, 6);
    const win = ticksToWin(sim, 300);
    expect(win).not.toBeNull();
    sim.reset();
    expect(ofType(run(sim, 300).flat(), "BLOCKED")).toEqual([]);
  });

  it.each([
    [3, 7],
    [4, 9],
    [7, 15],
  ])("contre-exemple : boucle de largeur %i (P = %i) → la jauge se remplit, mais la boucle frotte sans fin", (width) => {
    const sim = new Simulation(LEVEL_4);
    buildLevel4(sim, width);
    const ticks = run(sim, 400);
    const events = ticks.flat();
    expect(sim.completed).toBe(false);
    expect(ofType(events, "COLLECT_FAIL")).toEqual([]);
    expect(Math.max(...ofType(events, "COLLECT_SUCCESS").map((e) => e.progress))).toBe(12);
    // Jamais 16 ticks d'affilée sans BLOCKED, même en régime établi.
    const blockedTicks = ticks.flatMap((tick, i) => (ofType(tick, "BLOCKED").length > 0 ? [i] : []));
    const gaps = blockedTicks.slice(1).map((t, i) => t - (blockedTicks[i] ?? 0));
    expect(Math.max(...gaps)).toBeLessThan(LEVEL_4.stableTicks ?? 0);
    expect(399 - (blockedTicks.at(-1) ?? 0)).toBeLessThan(LEVEL_4.stableTicks ?? 0);
  });

  it("contre-exemple : une ligne avec un Transpositeur, sans Boucleur → 12 notes valides, mais aucun écho", () => {
    const sim = new Simulation(LEVEL_4);
    buildStraightLine(sim);
    const events = run(sim, 1000).flat();
    const collected = ofType(events, "COLLECT_SUCCESS");
    expect(collected.at(-1)).toMatchObject({ progress: 12, echoes: 0 });
    for (const type of ["BLOCKED", "COLLECT_FAIL"] as const) expect(ofType(events, type)).toEqual([]);
    expect(sim.completed).toBe(false);

    // C'est bien `minEchoes` qui ferme le raccourci : sans lui, la même ligne gagnait.
    const collectors = LEVEL_4.collectors.map(({ minEchoes: _, ...rest }) => rest);
    const before = new Simulation({ ...LEVEL_4, collectors });
    buildStraightLine(before);
    expect(ticksToWin(before, 1000)).toBe(99);
  });

  it("contre-exemple : Boucleur non refermé → un seul écho par impulsion, 6 sur 12", () => {
    const sim = new Simulation(LEVEL_4);
    buildOpenLooper(sim);
    const events = run(sim, 1000).flat();
    expect(ofType(events, "COLLECT_SUCCESS").at(-1)).toMatchObject({ progress: 12, echoes: 6 });
    for (const type of ["BLOCKED", "COLLECT_FAIL"] as const) expect(ofType(events, type)).toEqual([]);
    expect(sim.completed).toBe(false);
  });

  it("variante acceptée : deux Boucleurs en cascade, sans boucle fermée, donnent aussi 8 échos sur 12", () => {
    const sim = new Simulation(LEVEL_4);
    buildTwoLoopers(sim);
    expect(ticksToWin(sim, 300)).not.toBeNull();
  });

  it("contre-exemple : sans Transpositeur, le Ré arrive tel quel → COLLECT_FAIL", () => {
    const sim = new Simulation(LEVEL_4);
    buildLevel4(sim, 5, false);
    const events = run(sim, 100).flat();
    expect(ofType(events, "COLLECT_SUCCESS")).toEqual([]);
    expect(ofType(events, "COLLECT_FAIL").length).toBeGreaterThan(0);
    expect(sim.completed).toBe(false);
  });
});
