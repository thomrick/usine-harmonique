import { describe, expect, it } from "vitest";
import { transposeUp, type MusicNoteToken } from "../../src/core";

const token = (degree: number, octaveOffset: -1 | 0 | 1 = 0): MusicNoteToken => ({
  id: "t",
  degree,
  octaveOffset,
  shape: "circle",
});

describe("transposeUp", () => {
  it("monte d'un degré dans la gamme", () => {
    expect(transposeUp(token(0), 5)).toEqual(token(1));
    expect(transposeUp(token(3), 5)).toEqual(token(4));
  });

  it("passe à l'octave supérieure après le dernier degré", () => {
    expect(transposeUp(token(4, 0), 5)).toEqual(token(0, 1));
    expect(transposeUp(token(4, -1), 5)).toEqual(token(0, 0));
  });

  it("reste sur la note à l'octave maximale", () => {
    expect(transposeUp(token(4, 1), 5)).toEqual(token(4, 1));
  });

  it("ne modifie pas le token d'origine", () => {
    const original = token(1);
    transposeUp(original, 5);
    expect(original.degree).toBe(1);
  });
});
