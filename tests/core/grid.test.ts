import { describe, expect, it } from "vitest";
import { directionBetween, neighbor, opposite, rotateClockwise } from "../../src/core";

describe("grille", () => {
  it("tourne dans le sens horaire et revient au départ après 4 rotations", () => {
    expect(rotateClockwise("UP")).toBe("RIGHT");
    expect(rotateClockwise("LEFT")).toBe("UP");
    let dir = rotateClockwise("DOWN");
    for (let i = 0; i < 3; i++) dir = rotateClockwise(dir);
    expect(dir).toBe("DOWN");
  });

  it("calcule l'opposé d'une direction", () => {
    expect(opposite("RIGHT")).toBe("LEFT");
    expect(opposite("UP")).toBe("DOWN");
  });

  it("trouve la direction entre deux cases adjacentes uniquement", () => {
    expect(directionBetween({ x: 2, y: 2 }, { x: 2, y: 1 })).toBe("UP");
    expect(directionBetween({ x: 2, y: 2 }, { x: 3, y: 2 })).toBe("RIGHT");
    expect(directionBetween({ x: 2, y: 2 }, { x: 3, y: 3 })).toBeNull();
  });

  it("renvoie null pour un voisin hors de la grille", () => {
    const size = { width: 3, height: 3 };
    expect(neighbor(size, 2, 1, "RIGHT")).toBeNull();
    expect(neighbor(size, 1, 1, "DOWN")).toEqual({ x: 1, y: 2 });
  });
});
