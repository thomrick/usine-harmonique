import { describe, expect, it } from "vitest";
import { findLevel, LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4, LEVELS } from "../../../src/core";

describe("Liste des niveaux", () => {
  it("enchaîne les Niveaux 1 à 4, avec des ids uniques", () => {
    expect(LEVELS).toEqual([LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4]);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
  });

  it("retrouve un niveau par son id", () => {
    expect(findLevel("level-1")).toBe(LEVEL_1);
    expect(findLevel("level-2")).toBe(LEVEL_2);
    expect(findLevel("level-3")).toBe(LEVEL_3);
    expect(findLevel("level-4")).toBe(LEVEL_4);
    expect(findLevel("inconnu")).toBeUndefined();
  });

  it("chaque niveau rend disponibles les outils des niveaux précédents", () => {
    LEVELS.slice(1).forEach((level, i) => {
      for (const tool of LEVELS[i]?.tools ?? []) expect(level.tools).toContain(tool);
    });
  });
});
