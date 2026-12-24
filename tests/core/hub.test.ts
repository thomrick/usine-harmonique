import { describe, expect, it } from "vitest";
import { hubEntries, hubSlotAt, hubSlots, isHubCell, type HubSpec } from "../../src/core";

const HUB: HubSpec = { x: 46, y: 46, size: 8, entriesPerSide: 6 };

describe("Bloc central", () => {
  it("occupe un carré de 8 × 8 cases", () => {
    expect(isHubCell(HUB, 46, 46)).toBe(true);
    expect(isHubCell(HUB, 53, 53)).toBe(true);
    expect(isHubCell(HUB, 54, 50)).toBe(false);
  });

  it("offre 8 emplacements par côté, dont les 6 du milieu ouverts", () => {
    expect(hubSlots(HUB)).toHaveLength(32);
    expect(hubSlotAt(HUB, 46, 45)).toEqual({ side: "UP", x: 46, y: 45, open: false });
    expect(hubSlotAt(HUB, 47, 45)).toEqual({ side: "UP", x: 47, y: 45, open: true });
    expect(hubSlotAt(HUB, 45, 45)).toBeNull();
    expect(hubSlotAt(HUB, 50, 50)).toBeNull();
  });

  it("classe ses entrées : gauche (bas → haut), haut (gauche → droite), droite (haut → bas), bas (droite → gauche)", () => {
    const range = [47, 48, 49, 50, 51, 52];
    const back = [...range].reverse();
    expect(hubEntries(HUB).map(({ x, y }) => [x, y])).toEqual([
      ...back.map((y) => [45, y]),
      ...range.map((x) => [x, 45]),
      ...range.map((y) => [54, y]),
      ...back.map((x) => [x, 54]),
    ]);
  });
});
