import { describe, expect, it } from "vitest";
import { LEVELS, type Simulation } from "../../../src/core";
import { ofType, run } from "../helpers";
import { atLevel, BUILDERS } from "./solutions";

/** Ticks avant la fin du niveau en cours (null : pas terminé en `limit` ticks), et ses mesures fausses. */
function playUntilDone(sim: Simulation, limit = 400): { ticks: number | null; misses: number } {
  const id = sim.level?.id;
  let misses = 0;
  for (let i = 1; i <= limit; i++) {
    const events = sim.step(sim.tick + 1);
    misses += ofType(events, "SCORE_MISS").length;
    if (ofType(events, "LEVEL_COMPLETE").some((e) => e.levelId === id)) return { ticks: i, misses };
  }
  return { ticks: null, misses };
}

/**
 * Solutions de référence (tests/core/helpers.ts) : chaque niveau part de l'usine du précédent.
 * Sans rien ajouter, le niveau ne se termine pas ; avec sa solution, il se termine en 4 mesures justes
 * d'affilée, après au plus deux mesures de mise en place (notes déjà en route, latence d'une mesure).
 */
describe.each(LEVELS.map((level, i) => [i + 1, level.id] as const))("Niveau %i (%s)", (n, id) => {
  it("ne se termine pas avec l'usine du niveau précédent", () => {
    const sim = atLevel(n);
    expect(sim.level?.id).toBe(id);
    expect(playUntilDone(sim, 160).ticks).toBeNull();
  });

  it("se termine avec sa solution de référence", () => {
    const sim = atLevel(n);
    BUILDERS[n - 1]?.(sim);
    const { ticks } = playUntilDone(sim);
    expect(ticks).not.toBeNull();
    expect(ticks ?? Infinity).toBeLessThanOrEqual(6 * 16);
  });
});

describe("Fin de partie", () => {
  it("après « Veilleuse », l'usine joue en écoute libre : plus de jugement", () => {
    const sim = atLevel(LEVELS.length + 1);
    expect(sim.completed).toBe(true);
    const events = run(sim, 64).flat();
    expect(ofType(events, "SCORE_MISS")).toEqual([]);
    expect(ofType(events, "PLAY").length).toBeGreaterThan(64);
  });
});
