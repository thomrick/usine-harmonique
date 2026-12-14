import { describe, expect, it } from "vitest";
import { LEVEL_5, Simulation, type Direction, type PlaceableKind } from "../../../src/core";
import { ofType, run } from "../helpers";

type Kind = PlaceableKind;

function put(sim: Simulation, kind: Kind, x: number, y: number, dir: Direction): void {
  const result = sim.place(kind, x, y, dir);
  if (!result.ok) throw new Error(`${kind} (${x}, ${y}) : ${result.reason}`);
}

/** Ligne horizontale de x0 à x1 inclus ; `special` remplace le tapis à certaines abscisses. */
function row(sim: Simulation, y: number, x0: number, x1: number, dir: Direction, special: Readonly<Record<number, Kind>> = {}): void {
  const step = x1 >= x0 ? 1 : -1;
  for (let x = x0; x !== x1 + step; x += step) put(sim, special[x] ?? "belt", x, y, dir);
}

interface Level5Options {
  /** Détour de la Basse : 16 cases (sinon ligne droite de 14 cases, hors temps fort). */
  readonly bassDetour: boolean;
  /** Ligne de la branche haute du losange (1 : 2 cases de plus que la basse ; 2 : même longueur). */
  readonly chordTopRow: 1 | 2;
  /** 3e Diviseur (sinon un tapis envoie toute la moitié Mélodie, une particule toutes les 4 ticks, dans la boucle). */
  readonly melodySplit: boolean;
}

const REFERENCE: Level5Options = { bassDetour: true, chordTopRow: 1, melodySplit: true };

/**
 * Solution de référence (grille 16 × 10) :
 * - Source B (0, 4) → Diviseur 1 (1, 4) : gauche (haut) vers les Accords, droite (bas) vers la Mélodie.
 * - Accords : tapis (1, 3) → Diviseur 2 (2, 3) ; branche haute par la ligne 1 avec 3 Transpositeurs (Do5),
 *   branche basse par la ligne 4 avec 2 Transpositeurs (La4), 2 cases plus courte → Fusionneur (14, 3).
 * - Mélodie : Diviseur 3 (1, 5) vers le bas ; à gauche de sa marche (vers la droite) une ligne directe
 *   Transpositeur → Sol4 par la ligne 5 jusqu'au Collecteur (par le haut) ; à droite, descente en (0, 5..6),
 *   Transpositeur (1, 7) hors boucle, puis boucle de 10 cases Jonction (2, 7) → Boucleur (6, 7),
 *   retour par la ligne 8 avec un Transpositeur ; sortie par la ligne 7 vers le Collecteur (par le bas).
 * - Basse : Source A (0, 9) → ligne 9, détour par (13, 8)–(14, 8) : 16 cases, un multiple de 8.
 */
function buildLevel5(sim: Simulation, options: Level5Options = REFERENCE): void {
  put(sim, "splitter", 1, 4, "RIGHT");

  // Accords.
  put(sim, "belt", 1, 3, "RIGHT");
  put(sim, "splitter", 2, 3, "RIGHT");
  put(sim, "merger", 14, 3, "RIGHT");
  const top = options.chordTopRow;
  for (let y = 2; y > top; y--) put(sim, "belt", 2, y, "UP");
  row(sim, top, 2, 13, "RIGHT", { 4: "transposer", 6: "transposer", 8: "transposer" });
  for (let y = top; y < 3; y++) put(sim, "belt", 14, y, "DOWN");
  row(sim, 4, 2, 13, "RIGHT", { 5: "transposer", 7: "transposer" });
  put(sim, "belt", 14, 4, "UP");

  // Mélodie : ligne directe (Sol4).
  if (options.melodySplit) put(sim, "splitter", 1, 5, "DOWN");
  else put(sim, "belt", 1, 5, "LEFT");
  row(sim, 5, 2, 14, "RIGHT", { 2: "transposer" });
  put(sim, "belt", 15, 5, "DOWN");
  // Mélodie : boucle d'arpège.
  put(sim, "belt", 0, 5, "DOWN");
  put(sim, "belt", 0, 6, "DOWN");
  put(sim, "belt", 0, 7, "RIGHT");
  put(sim, "transposer", 1, 7, "RIGHT");
  row(sim, 7, 2, 5, "RIGHT");
  put(sim, "looper", 6, 7, "RIGHT");
  row(sim, 7, 7, 14, "RIGHT");
  put(sim, "belt", 15, 7, "UP");
  row(sim, 8, 6, 3, "LEFT", { 4: "transposer" });
  put(sim, "belt", 2, 8, "UP");

  // Basse.
  if (options.bassDetour) {
    row(sim, 9, 1, 12, "RIGHT");
    put(sim, "belt", 13, 9, "UP");
    put(sim, "belt", 13, 8, "RIGHT");
    put(sim, "belt", 14, 8, "DOWN");
    put(sim, "belt", 14, 9, "RIGHT");
  } else {
    row(sim, 9, 1, 14, "RIGHT");
  }
}

function ticksToWin(sim: Simulation, limit: number): number | null {
  for (let i = 0; i < limit; i++) {
    sim.step(sim.tick + 1);
    if (sim.completed) return sim.tick;
  }
  return null;
}

/** Tick de victoire de la solution de référence (80 ticks ≈ 10,2 s à 118 BPM). */
const WIN_TICK = 79;

const DISTURBANCES = ["BLOCKED", "COLLECT_FAIL", "FUSE_FAIL"] as const;

describe("Niveau 5 « La Symphonie Mécanique » — solution de référence", () => {
  it("est configuré comme dans docs/04-levels-progression.md", () => {
    expect(LEVEL_5).toMatchObject({ width: 16, height: 10, bpm: 118, loopCycles: 3, stableTicks: 32 });
    expect(LEVEL_5.scale).toMatchObject({ root: "F3", intervals: [0, 2, 4, 7, 9] });
    expect(LEVEL_5.tools).toEqual(["belt", "transposer", "splitter", "merger", "looper"]);
    expect(LEVEL_5.sources).toEqual([
      expect.objectContaining({ interval: 2, degree: 0, octaveOffset: 1, timbre: "sine" }),
      expect.objectContaining({ interval: 8, degree: 0, octaveOffset: 0, timbre: "pluck" }),
    ]);
    expect(LEVEL_5.collectors).toEqual([
      expect.objectContaining({ expectedChord: [7, 8], target: 8 }),
      expect.objectContaining({ acceptedNotes: [6, 7, 8], target: 12 }),
      expect.objectContaining({ expectedNote: 0, beatPeriod: 8, target: 8 }),
    ]);
  });

  it("gagne avec les 7 machines, sans aucun accroc (Sources comprises)", () => {
    const sim = new Simulation(LEVEL_5);
    buildLevel5(sim);
    expect(ticksToWin(sim, 400)).toBe(WIN_TICK);
    sim.reset();
    const ticks = run(sim, WIN_TICK + 1);
    const events = ticks.flat();
    for (const type of DISTURBANCES) expect(ofType(events, type)).toEqual([]);
    expect(ticks.findIndex((tick) => ofType(tick, "LEVEL_COMPLETE").length > 0)).toBe(WIN_TICK);

    const at = (y: number) => ofType(events, "COLLECT_SUCCESS").filter((e) => e.y === y);
    // Accords [La4, Do5], fusionnés sans dissonance.
    expect(at(3).every((e) => e.token.chordDegrees?.join() === "7,8")).toBe(true);
    // Mélodie : l'arpège complet Sol4, La4, Do5, avec des échos de la boucle.
    const melody = at(6).map((e) => e.token.degree + 5 * e.token.octaveOffset);
    expect(new Set(melody)).toEqual(new Set([6, 7, 8]));
    expect(at(6).some((e) => (e.token.echo ?? 0) === 2)).toBe(true);
    // Basse : Fa3, timbre pluck, collectée sur les temps forts.
    const bassTicks = ticks.flatMap((tick, i) => (ofType(tick, "COLLECT_SUCCESS").some((e) => e.y === 9) ? [i] : []));
    expect(bassTicks.every((t) => t % 8 === 0)).toBe(true);
    expect(at(9).every((e) => e.token.timbre === "pluck" && e.token.degree === 0 && e.token.octaveOffset === 0)).toBe(true);
  });

  it("Écoute Libre : après la victoire, l'usine continue de jouer et la victoire reste acquise", () => {
    const sim = new Simulation(LEVEL_5);
    buildLevel5(sim);
    const events = run(sim, WIN_TICK + 1 + 400).flat();
    expect(sim.completed).toBe(true);
    expect(ofType(events, "LEVEL_COMPLETE")).toHaveLength(1);
    for (const type of DISTURBANCES) expect(ofType(events, type)).toEqual([]);
    expect(ofType(events, "COLLECT_SUCCESS").length).toBeGreaterThan(200);
  });

  it("contre-exemple : Basse en ligne droite (14 cases) → hors temps fort, COLLECT_FAIL à chaque note", () => {
    const sim = new Simulation(LEVEL_5);
    buildLevel5(sim, { ...REFERENCE, bassDetour: false });
    const events = run(sim, 300).flat();
    const fails = ofType(events, "COLLECT_FAIL");
    expect(fails.length).toBeGreaterThan(20);
    expect(fails.every((e) => e.y === 9 && e.token.degree === 0)).toBe(true);
    expect(sim.completed).toBe(false);
  });

  it("contre-exemple : branches du losange de même longueur → FUSE_FAIL, jamais de victoire", () => {
    const sim = new Simulation(LEVEL_5);
    buildLevel5(sim, { ...REFERENCE, chordTopRow: 2 });
    const events = run(sim, 300).flat();
    expect(ofType(events, "FUSE")).toEqual([]);
    expect(ofType(events, "FUSE_FAIL").length).toBeGreaterThan(20);
    expect(sim.completed).toBe(false);
  });

  it("contre-exemple : boucle de Mélodie alimentée toutes les 4 ticks → elle frotte sans fin", () => {
    const sim = new Simulation(LEVEL_5);
    buildLevel5(sim, { ...REFERENCE, melodySplit: false });
    const ticks = run(sim, 400);
    const events = ticks.flat();
    expect(ofType(events, "COLLECT_FAIL")).toEqual([]);
    expect(ofType(events, "BLOCKED").length).toBeGreaterThan(50);
    const blockedTicks = ticks.flatMap((tick, i) => (ofType(tick, "BLOCKED").length > 0 ? [i] : []));
    expect(399 - (blockedTicks.at(-1) ?? 0)).toBeLessThan(LEVEL_5.stableTicks ?? 0);
    expect(sim.completed).toBe(false);
  });
});
