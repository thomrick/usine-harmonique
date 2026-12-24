import { describe, expect, it } from "vitest";
import { BAR_SLOTS, findLevel, LEVELS, SLOT_TICKS, THEME } from "../../../src/core";

describe("Liste des niveaux", () => {
  it("compte cinq niveaux aux ids uniques, retrouvables par leur id", () => {
    expect(LEVELS.map((l) => l.id)).toEqual(["notes-charleston", "mesures-charleston", "croches-charleston", "portee-charleston-caisse", "portee-batterie"]);
    expect(findLevel("mesures-charleston")).toBe(LEVELS[1]);
    expect(findLevel("inconnu")).toBeUndefined();
  });

  it("chaque niveau rend disponibles les outils des niveaux précédents", () => {
    LEVELS.slice(1).forEach((level, i) => {
      for (const tool of LEVELS[i]?.tools ?? []) expect(level.tools).toContain(tool);
    });
  });

  it("le Niveau 1 demande des triangles, le Niveau 2 des Mesures avec un triangle aux cases 1, 3, 5 et 7", () => {
    expect(LEVELS[0]?.quotas).toEqual([{ kind: "note", shape: "triangle", count: 16 }]);
    const quota = LEVELS[1]?.quotas[0];
    if (quota?.kind !== "bar") throw new Error("Mesures attendues");
    expect(quota.slots).toHaveLength(BAR_SLOTS);
    expect(quota.slots.flatMap((shape, i) => (shape === "triangle" ? [i + 1] : []))).toEqual([1, 3, 5, 7]);
    expect(quota.slots.filter((shape) => shape === null)).toHaveLength(4);
  });

  it("le Niveau 3 demande le charleston du thème : une croche dans chaque case", () => {
    const quota = LEVELS[2]?.quotas[0];
    const bar = 4 * 16;
    const hat = THEME.tracks.find((t) => t.voice === "hat")?.notes.filter((n) => n.step >= bar && n.step < bar + 16) ?? [];
    const steps = quota?.kind === "bar" ? quota.slots.flatMap((shape, i) => (shape === "triangle" ? [i * SLOT_TICKS] : [])) : [];
    expect(steps).toEqual(hat.map((n) => n.step - bar));
  });

  it("le Niveau 5 demande la batterie complète du thème", () => {
    const quota = LEVELS[4]?.quotas[0];
    const bar = 4 * 16;
    const steps = (voice: string): number[] =>
      (THEME.tracks.find((t) => t.voice === voice)?.notes ?? []).filter((n) => n.step >= bar && n.step < bar + 16).map((n) => n.step - bar);
    const asked = quota?.kind === "stave" ? quota.bars.map((slots) => slots.flatMap((shape, i) => (shape ? [i * SLOT_TICKS] : []))) : [];
    expect(asked).toEqual([steps("hat"), steps("snare"), steps("kick")]);
  });
});
