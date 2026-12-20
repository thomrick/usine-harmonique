import type { ScaleDefinition } from "./config/scales";
import type { ScoreNote } from "./config/score";
import { CHORD_ROOTS } from "./config/theme";
import { GATE_STEPS } from "./config/timing";
import { shapeIndex } from "./config/voices";
import type { Direction } from "./grid";
import { noteIndex } from "./notes";
import { STEPS_PER_BAR } from "./song";
import type { MusicNoteToken, Octave } from "./types";

/**
 * Porte : entrée par l'arrière, sortie vers l'avant. Un séquenceur de 4 mesures (64 doubles-croches) :
 * une particule ne passe que si la case de son temps musical est ouverte ; sinon elle est jetée.
 */
export interface GateMachine {
  readonly kind: "gate";
  readonly x: number;
  readonly y: number;
  dir: Direction;
  /** Cases ouvertes, une par double-croche de la boucle de 4 mesures. */
  readonly steps: boolean[];
  /** Dernière note vue (pour guider la programmation), null tant qu'aucune n'est passée. */
  lastNote: ScoreNote | null;
}

/**
 * Harmoniseur : entrée par l'arrière, sortie vers l'avant. Transpose la note selon l'accord de la
 * mesure où elle sera jouée (grille du thème : Do, La m, Mi m, Sol) : un Do devient la fondamentale.
 */
export interface HarmonizerMachine {
  readonly kind: "harmonizer";
  readonly x: number;
  readonly y: number;
  dir: Direction;
}

export const createGate = (x: number, y: number, dir: Direction, steps?: readonly boolean[]): GateMachine => ({
  kind: "gate",
  x,
  y,
  dir,
  steps: Array.from({ length: GATE_STEPS }, (_, i) => steps?.[i] ?? false),
  lastNote: null,
});

/** Temps musical d'une particule : son tick de jeu, ou le tick courant sur une carte sans latence. */
export const musicalTick = (token: MusicNoteToken, tick: number): number => token.playAt ?? tick;

/** La Porte laisse-t-elle passer une particule jouée au tick `at` ? */
export const gateOpen = (gate: GateMachine, at: number): boolean => gate.steps[at % GATE_STEPS] ?? false;

/** Décalage (en degrés de la gamme) de l'accord de la mesure où tombe le tick `at`. */
export function chordShift(at: number, scale: ScaleDefinition): number {
  const bar = Math.floor(at / STEPS_PER_BAR) % CHORD_ROOTS.length;
  return shapeIndex("square", CHORD_ROOTS[bar] ?? "C2", scale) ?? 0;
}

const clampOctave = (octave: number): Octave => (octave < 0 ? -1 : octave > 0 ? 1 : 0);

/** Décale une particule (ou chaque note d'un Accord) de `shift` degrés ; l'octave reste dans [-1, 1]. */
export function shiftToken(token: MusicNoteToken, shift: number, scaleLength: number): MusicNoteToken {
  const index = noteIndex(token.degree, token.octaveOffset, scaleLength) + shift;
  const degree = ((index % scaleLength) + scaleLength) % scaleLength;
  const octaveOffset = clampOctave(Math.floor(index / scaleLength));
  const chord = token.chordDegrees?.map((n) => n + shift);
  return { ...token, degree, octaveOffset, ...(chord ? { chordDegrees: chord } : {}) };
}

/** La note harmonisée pour la mesure où elle sera jouée. */
export const harmonize = (token: MusicNoteToken, tick: number, scale: ScaleDefinition): MusicNoteToken =>
  shiftToken(token, chordShift(musicalTick(token, tick), scale), scale.intervals.length);
