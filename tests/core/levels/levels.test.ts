import { describe, expect, it } from "vitest";
import { BAR_TICKS, LEVELS, type Simulation } from "../../../src/core";
import { ofType, run } from "../helpers";
import { atLevel, buildLevel2, buildLevel3, BUILDERS } from "./solutions";

/** Ticks avant la fin du niveau en cours (null : pas terminé en `limit` ticks). */
function ticksUntilDone(sim: Simulation, limit = 400): number | null {
  const id = sim.level?.id;
  for (let i = 1; i <= limit; i++) {
    if (ofType(sim.step(sim.tick + 1), "LEVEL_COMPLETE").some((e) => e.levelId === id)) return i;
  }
  return null;
}

describe.each(LEVELS.map((level, i) => [i + 1, level.id] as const))("Niveau %i (%s)", (n, id) => {
  it("ne se termine pas avec l'usine du niveau précédent", () => {
    const sim = atLevel(n);
    expect(sim.level?.id).toBe(id);
    expect(ticksUntilDone(sim)).toBeNull();
  });

  it("se termine avec sa solution de référence", () => {
    const sim = atLevel(n);
    BUILDERS[n - 1]?.(sim);
    const ticks = ticksUntilDone(sim);
    expect(ticks).not.toBeNull();
    // Le compte des livraisons, plus trois mesures de mise en route.
    expect(ticks ?? Infinity).toBeLessThanOrEqual((n === 1 ? 16 * 4 : 8 * BAR_TICKS) + 3 * BAR_TICKS);
  });
});

describe("Niveau 2 : l'usine de référence", () => {
  it("joue un charleston sur chaque temps, sans trou entre les Mesures", () => {
    const sim = atLevel(2);
    // Sans la ligne du Niveau 1, qui joue ses Notes directement.
    sim.remove(97, 86);
    buildLevel2(sim);
    run(sim, 64);
    const ticks = run(sim, 64).map((events) => ofType(events, "PLAY").length);
    const first = ticks.findIndex((n) => n > 0);
    expect(first).toBeLessThan(4);
    expect(ticks).toEqual(ticks.map((_, i) => (i % 4 === first ? 1 : 0)));
  });

  it("contre-exemple : sans la ligne de l'emplacement 7, aucune Mesure ne compte", () => {
    const sim = atLevel(2);
    buildLevel2(sim);
    sim.remove(100, 90);
    expect(ticksUntilDone(sim)).toBeNull();
    expect(sim.world.progress).toBe(0);
  });
});

describe("Niveau 3 : l'usine de référence", () => {
  it("joue le charleston du thème, en croches", () => {
    const sim = atLevel(3);
    sim.remove(97, 86);
    buildLevel3(sim);
    run(sim, 6 * BAR_TICKS);
    const ticks = run(sim, 64).map((events) => ofType(events, "PLAY").length);
    const first = ticks.findIndex((n) => n > 0);
    expect(first).toBeLessThan(2);
    expect(ticks).toEqual(ticks.map((_, i) => (i % 2 === first ? 1 : 0)));
  });
});

describe("Fin des niveaux", () => {
  it("après le dernier niveau, l'usine continue de jouer en écoute libre", () => {
    const sim = atLevel(LEVELS.length + 1);
    expect(sim.completed).toBe(true);
    const events = run(sim, 64).flat();
    expect(ofType(events, "GOAL_PROGRESS")).toEqual([]);
    expect(ofType(events, "PLAY").length).toBeGreaterThan(16);
  });
});
