import { describe, expect, it } from "vitest";
import { hubEntries, hubEntryAt, isHubCell, type HubSpec } from "../../src/core";

const HUB: HubSpec = { x: 10, y: 20, size: 7 };

describe("Bloc central", () => {
  it("occupe un carré de 7 × 7 cases", () => {
    expect(isHubCell(HUB, 10, 20)).toBe(true);
    expect(isHubCell(HUB, 16, 26)).toBe(true);
    expect(isHubCell(HUB, 17, 23)).toBe(false);
  });

  it("a une entrée au milieu de chaque côté, par priorité : gauche, haut, droite, bas", () => {
    expect(hubEntries(HUB)).toEqual([
      { side: "LEFT", x: 9, y: 23 },
      { side: "UP", x: 13, y: 19 },
      { side: "RIGHT", x: 17, y: 23 },
      { side: "DOWN", x: 13, y: 27 },
    ]);
    expect(hubEntryAt(HUB, 13, 19)?.side).toBe("UP");
    expect(hubEntryAt(HUB, 12, 19)).toBeNull();
  });
});
