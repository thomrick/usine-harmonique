import { describe, expect, it } from "vitest";
import { C_MAJOR_PENTATONIC, expectedSteps, findLevel, LEVELS, SHAPE_VOICES, themeLoop } from "../../../src/core";

describe("Liste des niveaux", () => {
  it("compte neuf niveaux aux ids uniques, retrouvables par leur id", () => {
    expect(LEVELS).toHaveLength(9);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    expect(findLevel("veilleuse")).toBe(LEVELS[8]);
    expect(findLevel("inconnu")).toBeUndefined();
  });

  it("chaque niveau rend disponibles les outils des niveaux précédents", () => {
    LEVELS.slice(1).forEach((level, i) => {
      for (const tool of LEVELS[i]?.tools ?? []) expect(level.tools).toContain(tool);
    });
  });

  it("chaque niveau garde les formes du précédent et change la musique attendue", () => {
    const shapesOf = (i: number) => new Set(LEVELS[i]?.score?.tracks.map((t) => t.shape));
    const music = (i: number) => JSON.stringify(LEVELS[i]?.score?.tracks.map((t) => [t.shape, t.notes]));
    LEVELS.slice(1).forEach((_, i) => {
      for (const shape of shapesOf(i)) expect(shapesOf(i + 1).has(shape)).toBe(true);
      expect(music(i + 1)).not.toBe(music(i));
    });
  });

  it("toutes les partitions sont lisibles dans la gamme du jeu", () => {
    for (const level of LEVELS) expect(() => expectedSteps(level.score ?? { bars: 1, tracks: [], goalBars: 1 }, C_MAJOR_PENTATONIC)).not.toThrow();
  });

  it("le dernier niveau est le thème : batterie, basse et mélodie des mesures 5 à 8", () => {
    const last = LEVELS[LEVELS.length - 1]?.score;
    expect(last?.bars).toBe(4);
    for (const shape of ["circle", "square", "triangle", "diamond", "hexagon"] as const) {
      const notes = last?.tracks.filter((t) => t.shape === shape).flatMap((t) => t.notes) ?? [];
      expect(notes).toEqual(themeLoop(SHAPE_VOICES[shape].voice));
    }
  });
});
