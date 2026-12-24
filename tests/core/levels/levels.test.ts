import { describe, expect, it } from "vitest";
import { BAR_TICKS, isBar, LEVELS, type Simulation } from "../../../src/core";
import { mustPlace, ofType, run } from "../helpers";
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
    // Le compte des livraisons, plus la mise en route : trois mesures, six pour les longues lignes à partir du Niveau 4.
    expect(ticks ?? Infinity).toBeLessThanOrEqual((n === 1 ? 16 * 4 : 8 * BAR_TICKS) + (n >= 4 ? 6 : 3) * BAR_TICKS);
  });
});

describe("Niveau 2 : l'usine de référence", () => {
  it("joue un charleston sur chaque temps, sans trou entre les Mesures", () => {
    const sim = atLevel(2);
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

describe("Série de Mesures", () => {
  it.each([2, 3])("Niveau %i : la ligne de Notes du Niveau 1, laissée en place, empêche de finir", (n) => {
    const sim = atLevel(n);
    BUILDERS[n - 1]?.(sim);
    mustPlace(sim, "source", 97, 86, "DOWN");
    expect(ticksUntilDone(sim)).toBeNull();
    expect(sim.world.progress).toBeLessThanOrEqual(1);
  });

  it("une Note seule remet le compte à zéro ; la ligne coupée, le niveau se termine", () => {
    const sim = atLevel(2);
    buildLevel2(sim);
    while (sim.world.progress < 3) sim.step(sim.tick + 1);
    mustPlace(sim, "source", 97, 86, "DOWN");
    const events = run(sim, 14).flat();
    expect(ofType(events, "SERIES_BREAK")[0]?.lost).toBeGreaterThanOrEqual(3);
    expect(ofType(events, "GOAL_PROGRESS").some((e) => e.progress === 0)).toBe(true);
    sim.remove(97, 86);
    expect(ticksUntilDone(sim)).not.toBeNull();
  });
});

describe("Mesure ratée", () => {
  it("remet le compte à zéro, comme une Note seule", () => {
    const sim = atLevel(2);
    buildLevel2(sim);
    while (sim.world.progress < 3) sim.step(sim.tick + 1);
    // L'emplacement 7 n'est plus alimenté : les Mesures suivantes sortent incomplètes.
    sim.remove(100, 90);
    const breaks = ofType(run(sim, 4 * BAR_TICKS).flat(), "SERIES_BREAK");
    expect(breaks[0]?.lost).toBeGreaterThanOrEqual(3);
    expect(breaks[0] && isBar(breaks[0].token)).toBe(true);
    expect(sim.world.progress).toBe(0);
  });
});

describe("Niveaux 4 et 5 : l'usine de référence", () => {
  it.each([
    [4, ["triangle", "triangle", "diamond+triangle", "triangle", "triangle", "triangle", "diamond+triangle", "triangle"]],
    [5, ["hexagon+triangle", "triangle", "diamond+triangle", "triangle", "hexagon+triangle", "hexagon+triangle", "diamond+triangle", "triangle"]],
  ])("Niveau %i : joue toutes ses voix ensemble, Portée après Portée", (n, slots) => {
    const sim = atLevel(n + 1);
    if (n === 5) run(sim, BAR_TICKS);
    const sheets: string[][] = [];
    for (const events of run(sim, 4 * BAR_TICKS)) {
      if (ofType(events, "BAR_START").length > 0) sheets.push([]);
      const played = ofType(events, "PLAY").map((e) => e.token.shape).sort().join("+");
      if (played) sheets.at(-1)?.push(played);
    }
    expect(sheets.length).toBeGreaterThanOrEqual(4);
    for (const sheet of sheets.slice(0, 3)) expect(sheet).toEqual(slots);
  });
});

describe("Niveau 3 : l'usine de référence", () => {
  it("joue le charleston du thème, en croches", () => {
    const sim = atLevel(3);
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
