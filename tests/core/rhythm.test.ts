import { describe, expect, it } from "vitest";
import { LEVEL_4, LEVEL_5, LEVEL_6, Simulation, type LevelDefinition, type SourceSpec } from "../../src/core";
import { sameShapes } from "../../src/core/resolve/rhythm";
import { makeSetup, mustPlace, ofType, placeRow, run } from "./helpers";

type Line = Omit<SourceSpec, "x" | "y" | "dir"> & { readonly belts: number };

/**
 * Une ligne par rangée de la carte de test (8 × 3) : Source en x = 0, `belts` tapis,
 * puis un Collecteur, pour la demande de motif `level` (par défaut celle du Niveau 6).
 */
function rhythmSim(lines: readonly Line[], level: LevelDefinition = LEVEL_6): Simulation {
  const sim = new Simulation(
    makeSetup({
      sources: lines.map(({ belts: _, ...spec }, y) => ({ ...spec, x: 0, y, dir: "RIGHT" as const })),
      collectors: lines.map(({ belts }, y) => ({ x: belts + 1, y })),
      levels: [level],
    }),
  );
  lines.forEach(({ belts }, y) => placeRow(sim, "belt", 1, belts, y));
  return sim;
}

const progressOf = (sim: Simulation, ticks: number) =>
  ofType(run(sim, ticks).flat(), "GOAL_PROGRESS").map((e) => e.progress);

/** Triangle à chaque temps ; cercle et carré un temps sur deux, le carré un temps plus tard. */
const GROOVE: readonly Line[] = [
  { shape: "triangle", interval: 4, belts: 2 },
  { shape: "circle", interval: 8, belts: 2 },
  { shape: "square", interval: 8, belts: 6 },
];

describe("Demande de motif", () => {
  it("compte les temps réussis d'affilée : triangle + cercle, puis triangle + carré", () => {
    const sim = rhythmSim(GROOVE);
    const progress = progressOf(sim, 40);
    expect(progress.slice(0, 6)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("le même pas à chaque temps ne fait pas une série : cercles à chaque temps, pas de carré", () => {
    const sim = rhythmSim([
      { shape: "triangle", interval: 4, belts: 2 },
      { shape: "circle", interval: 4, belts: 2 },
    ]);
    expect(Math.max(...progressOf(sim, 40))).toBe(1);
  });

  it("un triangle décalé d'une double-croche n'arrive pas « en même temps »", () => {
    const sim = rhythmSim([
      { shape: "triangle", interval: 4, belts: 3 },
      { shape: "circle", interval: 8, belts: 2 },
      { shape: "square", interval: 8, belts: 6 },
    ]);
    expect(progressOf(sim, 40)).toEqual([]);
  });

  it("toutes les formes à chaque temps : rien ne compte", () => {
    const sim = rhythmSim([
      { shape: "triangle", interval: 4, belts: 2 },
      { shape: "circle", interval: 4, belts: 2 },
      { shape: "square", interval: 4, belts: 2 },
    ]);
    expect(progressOf(sim, 40)).toEqual([]);
  });

  it("un temps manqué casse la série, qui repart de zéro", () => {
    const sim = rhythmSim(GROOVE);
    run(sim, 20);
    expect(sim.world.progress).toBeGreaterThan(2);
    // On coupe la ligne des triangles : le temps suivant manque son charleston.
    sim.remove(1, 0);
    const events = ofType(run(sim, 12).flat(), "GOAL_PROGRESS");
    expect(events.map((e) => e.progress)).toContain(0);
  });

  it("après un chargement, la série sauvegardée continue si le temps suivant est le bon pas", () => {
    const resumed = rhythmSim(GROOVE);
    resumed.world.progress = 4; // pas attendu : 4 % 2 = 0, triangle + cercle
    expect(progressOf(resumed, 8)[0]).toBe(5);
    // Triangles seuls : aucun temps n'est juste pour le Groove, la série sauvegardée est perdue.
    const broken = rhythmSim([{ shape: "triangle", interval: 4, belts: 2 }]);
    broken.world.progress = 5;
    expect(progressOf(broken, 8)).toEqual([0]);
  });

  it("Niveau 4 : triangle + cercle à chaque temps ; les carrés sont ignorés", () => {
    const sim = rhythmSim(
      [
        { shape: "triangle", interval: 4, belts: 2 },
        { shape: "circle", interval: 4, belts: 2 },
        { shape: "square", interval: 4, belts: 3 },
      ],
      LEVEL_4,
    );
    expect(progressOf(sim, 30).slice(0, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("Niveau 5 : le carré doit tomber sur les temps 2 et 4, pas sur les temps 1 et 3", () => {
    // Même ligne de carrés, 4 tapis de plus : un temps de décalage. Avec 2 tapis, le carré tombe
    // sur les temps 1 et 3 ; avec 6, sur les temps 2 et 4.
    const early = rhythmSim(
      [
        { shape: "triangle", interval: 4, belts: 2 },
        { shape: "square", interval: 8, belts: 2 },
      ],
      LEVEL_5,
    );
    const late = rhythmSim(
      [
        { shape: "triangle", interval: 4, belts: 2 },
        { shape: "square", interval: 8, belts: 6 },
      ],
      LEVEL_5,
    );
    expect(Math.max(0, ...progressOf(early, 40))).toBe(0);
    expect(Math.max(0, ...progressOf(late, 40))).toBeGreaterThanOrEqual(8);
  });

  it("compare les formes livrées au pas, chaque forme autant de fois", () => {
    expect(sameShapes(["circle", "triangle"], ["triangle", "circle"])).toBe(true);
    expect(sameShapes(["triangle", "triangle"], ["triangle", "circle"])).toBe(false);
    expect(sameShapes(["triangle"], ["triangle", "circle"])).toBe(false);
    expect(sameShapes(["triangle", "circle", "circle"], ["triangle", "circle"])).toBe(false);
  });
});

describe("Cadence d'une Source", () => {
  it("alterne entre une particule à chaque temps et un temps sur deux", () => {
    const sim = new Simulation(makeSetup({ sources: [{ x: 0, y: 1, dir: "RIGHT", shape: "circle" }], collectors: [{ x: 2, y: 1 }] }));
    mustPlace(sim, "belt", 1, 1);
    expect(sim.cycleCadence(0, 1)).toEqual({ ok: true, value: 8 });
    expect(ofType(run(sim, 32).flat(), "SPAWN")).toHaveLength(4);
    expect(sim.cycleCadence(0, 1)).toEqual({ ok: true, value: 4 });
  });

  it("refuse une machine qui n'est pas une Source, ou une case vide", () => {
    const sim = new Simulation(makeSetup({ collectors: [{ x: 2, y: 1 }] }));
    mustPlace(sim, "belt", 1, 1);
    expect(sim.cycleCadence(1, 1)).toEqual({ ok: false, reason: "Seule une Source a une cadence" });
    expect(sim.cycleCadence(3, 1).ok).toBe(false);
  });
});
