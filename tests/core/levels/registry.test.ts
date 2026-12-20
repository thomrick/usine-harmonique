import { describe, expect, it } from "vitest";
import { findLevel, LEVEL_1, LEVELS } from "../../../src/core";

describe("Liste des niveaux", () => {
  it("ne contient que le Niveau 1 (Niveaux 2 à 5 en pause), avec des ids uniques", () => {
    expect(LEVELS).toEqual([LEVEL_1]);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
  });

  it("retrouve un niveau par son id", () => {
    expect(findLevel("level-1")).toBe(LEVEL_1);
    expect(findLevel("inconnu")).toBeUndefined();
  });

  it("chaque niveau rend disponibles les outils des niveaux précédents", () => {
    LEVELS.slice(1).forEach((level, i) => {
      for (const tool of LEVELS[i]?.tools ?? []) expect(level.tools).toContain(tool);
    });
  });
});
