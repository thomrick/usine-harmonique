import type { CollectorExpectation } from "./config/levels";
import type { MusicNoteToken } from "./types";

/** Index absolu d'une note : `degree + octaveOffset × taille de la gamme` (docs/04 §Index absolu). */
export const noteIndex = (degree: number, octaveOffset: number, scaleLength: number): number =>
  degree + octaveOffset * scaleLength;

/** Index absolus portés par une particule : ceux de l'Accord, ou sa note unique. */
export function tokenNotes(token: MusicNoteToken, scaleLength: number): readonly number[] {
  return token.chordDegrees ?? [noteIndex(token.degree, token.octaveOffset, scaleLength)];
}

export const isChord = (token: MusicNoteToken): boolean => token.chordDegrees !== undefined;

/** Nature de l'attente d'un collecteur : une note, un Accord, ou une note parmi un ensemble. */
export type ExpectationKind = "note" | "chord" | "set";

export function expectationKind(expectation: CollectorExpectation): ExpectationKind {
  if (expectation.expectedChord !== undefined) return "chord";
  return expectation.acceptedNotes !== undefined ? "set" : "note";
}

/** Index absolus attendus par un collecteur (l'Accord, l'ensemble accepté, ou la note unique). */
export function expectedNotes(expectation: CollectorExpectation): readonly number[] {
  if (expectation.expectedChord !== undefined) return expectation.expectedChord;
  if (expectation.acceptedNotes !== undefined) return expectation.acceptedNotes;
  return [expectation.expectedNote];
}

/** La particule satisfait-elle l'attente ? Une note simple n'est jamais un Accord, et inversement. */
export function matchesExpectation(expectation: CollectorExpectation, token: MusicNoteToken, scaleLength: number): boolean {
  const notes = tokenNotes(token, scaleLength);
  if (expectation.expectedChord !== undefined) {
    const expected = expectation.expectedChord;
    return isChord(token) && notes.length === expected.length && notes.every((n, i) => n === expected[i]);
  }
  const note = notes[0];
  if (isChord(token) || note === undefined) return false;
  if (expectation.acceptedNotes !== undefined) return expectation.acceptedNotes.includes(note);
  return note === expectation.expectedNote;
}
