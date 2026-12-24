import type { NoteExpectation, Quota } from "./config/levels";
import { isBar, isSheet, isStave, type BarToken, type ItemToken, type MusicNoteToken, type Shape, type StaveToken } from "./types";

/** Index absolu d'une note : `degree + octaveOffset × taille de la gamme` (docs/04 §Index absolu). */
export const noteIndex = (degree: number, octaveOffset: number, scaleLength: number): number =>
  degree + octaveOffset * scaleLength;

/** Index absolus portés par une particule : ceux de l'Accord, ou sa note unique. */
export function tokenNotes(token: MusicNoteToken, scaleLength: number): readonly number[] {
  return token.chordDegrees ?? [noteIndex(token.degree, token.octaveOffset, scaleLength)];
}

export const isChord = (token: MusicNoteToken): boolean => token.chordDegrees !== undefined;

/** La particule satisfait-elle l'attente ? Une note simple n'est jamais un Accord, et inversement ; « n'importe quelle note » exclut les Accords. */
export function matchesExpectation(expectation: NoteExpectation, token: MusicNoteToken, scaleLength: number): boolean {
  const notes = tokenNotes(token, scaleLength);
  if (expectation.expectedChord !== undefined) {
    const expected = expectation.expectedChord;
    return isChord(token) && notes.length === expected.length && notes.every((n, i) => n === expected[i]);
  }
  const note = notes[0];
  if (isChord(token) || note === undefined) return false;
  if (expectation.acceptedNotes !== undefined) return expectation.acceptedNotes.includes(note);
  return expectation.expectedNote === undefined || note === expectation.expectedNote;
}

type SlotShapes = readonly (Shape | null)[];

/** La Mesure porte-t-elle exactement ces formes, case par case (une note en trop ou manquante ne va pas) ? */
const matchesBar = (slots: SlotShapes, bar: BarToken): boolean => slots.every((shape, i) => (bar.slots[i]?.shape ?? null) === shape);

/** La Portée a-t-elle exactement ces Mesures, dans n'importe quel ordre ? */
function matchesStave(bars: readonly SlotShapes[], stave: StaveToken): boolean {
  const left = [...stave.bars];
  for (const slots of bars) {
    const found = left.findIndex((bar) => matchesBar(slots, bar));
    if (found === -1) return false;
    left.splice(found, 1);
  }
  return left.length === 0;
}

/** La livraison remplit-elle cette part ? Une Note, une Mesure et une Portée ne se remplacent jamais. */
export function matchesQuota(quota: Quota, token: ItemToken, scaleLength: number): boolean {
  switch (quota.kind) {
    case "bar":
      return isBar(token) && matchesBar(quota.slots, token);
    case "stave":
      return isStave(token) && matchesStave(quota.bars, token);
    case "note":
      return !isSheet(token) && token.shape === quota.shape && matchesExpectation(quota, token, scaleLength);
  }
}
