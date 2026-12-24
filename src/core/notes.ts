import type { NoteExpectation, Quota } from "./config/levels";
import { isBar, type ItemToken, type MusicNoteToken } from "./types";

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

/**
 * La livraison remplit-elle cette part ? Une Mesure n'est jamais une Note, et inversement ; une Mesure doit
 * porter exactement les formes attendues, case par case (une note en trop ou manquante ne compte pas).
 */
export function matchesQuota(quota: Quota, token: ItemToken, scaleLength: number): boolean {
  if (quota.kind === "bar") return isBar(token) && quota.slots.every((shape, i) => (token.slots[i]?.shape ?? null) === shape);
  return !isBar(token) && token.shape === quota.shape && matchesExpectation(quota, token, scaleLength);
}
