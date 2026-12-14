import { describe, expect, it } from "vitest";
import { createWorld, findLevel, LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4, LEVEL_5, LEVELS } from "../../../src/core";

describe("Liste des niveaux", () => {
  it("suit l'ordre de la progression, avec des ids uniques", () => {
    expect(LEVELS).toEqual([LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4, LEVEL_5]);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
  });

  it("retrouve un niveau par son id", () => {
    expect(findLevel("level-2")).toBe(LEVEL_2);
    expect(findLevel("inconnu")).toBeUndefined();
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))("%s : sources et collecteurs sont dans la grille, sans chevauchement", (_, level) => {
    expect(() => createWorld(level)).not.toThrow();
  });

  it("chaque niveau rend disponibles les outils des niveaux précédents", () => {
    LEVELS.slice(1).forEach((level, i) => {
      for (const tool of LEVELS[i]?.tools ?? []) expect(level.tools).toContain(tool);
    });
  });
});
