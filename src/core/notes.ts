import type { LevelDefinition, NoteExpectation } from "./config/levels";
import type { MusicNoteToken } from "./types";

/** Index absolu d'une note : `degree + octaveOffset × taille de la gamme` (docs/04 §Index absolu). */
export const noteIndex = (degree: number, octaveOffset: number, scaleLength: number): number =>
  degree + octaveOffset * scaleLength;

/** Index absolus portés par une particule : ceux de l'Accord, ou sa note unique. */
export function tokenNotes(token: MusicNoteToken, scaleLength: number): readonly number[] {
  return token.chordDegrees ?? [noteIndex(token.degree, token.octaveOffset, scaleLength)];
}

export const isChord = (token: MusicNoteToken): boolean => token.chordDegrees !== undefined;

/** Nature de l'attente d'une demande : une note, un Accord, une note parmi un ensemble, ou n'importe quelle note. */
export type ExpectationKind = "note" | "chord" | "set" | "any";

export function expectationKind(expectation: NoteExpectation): ExpectationKind {
  if (expectation.expectedChord !== undefined) return "chord";
  if (expectation.acceptedNotes !== undefined) return "set";
  return expectation.expectedNote !== undefined ? "note" : "any";
}

/** Index absolus attendus par une demande (l'Accord, l'ensemble accepté, ou la note unique). */
export function expectedNotes(expectation: NoteExpectation): readonly number[] {
  if (expectation.expectedChord !== undefined) return expectation.expectedChord;
  if (expectation.acceptedNotes !== undefined) return expectation.acceptedNotes;
  return expectation.expectedNote !== undefined ? [expectation.expectedNote] : [];
}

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

/** La particule répond-elle à une demande de forme ? (bonne forme et bonne note ; un motif se juge par temps) */
export const matchesLevel = (level: LevelDefinition, token: MusicNoteToken, scaleLength: number): boolean =>
  level.pattern === undefined && token.shape === level.shape && matchesExpectation(level, token, scaleLength);
