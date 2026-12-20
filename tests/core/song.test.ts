import { describe, expect, it } from "vitest";
import { C_MAJOR_PENTATONIC, parseBars, pitchClass, songSteps, STEPS_PER_BAR, THEME } from "../../src/core";

describe("Partition : lecture des mesures", () => {
  it("lit les notes, leurs prolongations et les silences, case par case", () => {
    expect(parseBars(["E5 - - . D5 - . . x . . . . . . .", ". . C5 . . . . . . . . . . . . ."])).toEqual([
      { step: 0, note: "E5", length: 3 },
      { step: 4, note: "D5", length: 2 },
      { step: 8, note: "x", length: 1 },
      { step: 18, note: "C5", length: 1 },
    ]);
  });

  it("une note peut se prolonger sur la mesure suivante", () => {
    expect(parseBars(["C2 - - - - - - - - - - - - - - -", "- - - - . . . . . . . . . . . ."])).toEqual([{ step: 0, note: "C2", length: 20 }]);
  });

  it("refuse une mesure qui n'a pas 16 cases, ou un « - » sans note", () => {
    expect(() => parseBars(["C5 - -"])).toThrow("Mesure 1 : 3 cases au lieu de 16");
    expect(() => parseBars([". - . . . . . . . . . . . . . ."])).toThrow("« - » sans note");
  });

  it("donne la classe de hauteur d'une note", () => {
    expect(["C4", "E5", "A1", "C#3", "Bb2", "x"].map(pitchClass)).toEqual([0, 4, 9, 1, 10, null]);
  });
});

describe("Thème du jeu", () => {
  const total = songSteps(THEME);

  it("tient en 16 mesures, toutes les notes dans le morceau", () => {
    expect(total).toBe(16 * STEPS_PER_BAR);
    for (const track of THEME.tracks) {
      for (const note of track.notes) {
        expect(note.step).toBeGreaterThanOrEqual(0);
        expect(note.step + note.length).toBeLessThanOrEqual(total);
      }
    }
  });

  it("reste dans la gamme du jeu (Do majeur pentatonique), pour que l'usine puisse le rejouer", () => {
    const allowed = new Set(C_MAJOR_PENTATONIC.intervals);
    for (const track of THEME.tracks) {
      for (const { note } of track.notes) {
        const pc = pitchClass(note);
        if (pc !== null) expect(allowed.has(pc), `${track.voice} ${note}`).toBe(true);
      }
    }
  });

  it("chaque voix joue, la mélodie entre après l'intro de 4 mesures", () => {
    for (const track of THEME.tracks) expect(track.notes.length, track.voice).toBeGreaterThan(0);
    const lead = THEME.tracks.find((t) => t.voice === "lead");
    expect(lead?.notes[0]?.step).toBe(4 * STEPS_PER_BAR);
  });

  it("une voix monophonique ne joue jamais deux notes à la fois", () => {
    for (const track of THEME.tracks.filter((t) => t.voice !== "pad")) {
      track.notes.forEach((note, i) => {
        const next = track.notes[i + 1];
        if (next) expect(note.step + note.length, `${track.voice} case ${note.step}`).toBeLessThanOrEqual(next.step);
      });
    }
  });
});
