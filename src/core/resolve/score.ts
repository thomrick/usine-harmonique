import { expectedAt, loopTicks, scoreKey, type ScoreNote } from "../config/score";
import { isPitched } from "../config/voices";
import type { GameEvent } from "../events";
import { noteIndex } from "../notes";
import { STEPS_PER_BAR } from "../song";
import type { MusicNoteToken } from "../types";
import { currentLevel, type World } from "../world";
import { completeLevel, progressEvent } from "./demand";

/** Note jouée, telle que la partition la juge : la hauteur d'une percussion n'est pas jugée. */
function scoreNoteOf(token: MusicNoteToken, scaleLength: number): ScoreNote {
  const index = isPitched(token.shape) ? noteIndex(token.degree, token.octaveOffset, scaleLength) : null;
  return { shape: token.shape, index };
}

/** Notes de `from` absentes de `of` (multiensembles, comparés par clé). */
function minus(from: readonly ScoreNote[], of: readonly ScoreNote[]): ScoreNote[] {
  const left = of.map(scoreKey);
  return from.filter((note) => {
    const i = left.indexOf(scoreKey(note));
    if (i === -1) return true;
    left.splice(i, 1);
    return false;
  });
}

/**
 * Étape finale d'un tick, pour un niveau à partition : compare les notes jouées par le bloc à ce tick
 * aux notes attendues (seules comptent les formes de la partition ; un Accord n'en remplit aucune).
 * - Une différence (note manquante ou en trop) rend la mesure fausse : SCORE_MISS.
 * - En fin de mesure : une mesure juste allonge la série, une fausse la remet à zéro (GOAL_PROGRESS) ;
 *   au bout de `goalBars` mesures justes d'affilée, le niveau est terminé.
 */
export function scoreStep(world: World, tick: number, events: GameEvent[]): void {
  const played = world.judge.played;
  world.judge.played = [];
  const level = currentLevel(world);
  const score = level?.score;
  if (!level || !score) return;
  const scaleLength = world.scale.intervals.length;
  const judged = new Set(score.tracks.map((t) => t.shape));
  const heard = played.filter((t) => judged.has(t.shape) && t.chordDegrees === undefined).map((t) => scoreNoteOf(t, scaleLength));
  const expected = expectedAt(score, world.scale, tick);
  const missing = minus(expected, heard);
  const extra = minus(heard, expected);
  if (missing.length > 0 || extra.length > 0) {
    world.judge.barOk = false;
    events.push({ type: "SCORE_MISS", tick, step: tick % loopTicks(score), missing, extra });
  }
  if (tick % STEPS_PER_BAR !== STEPS_PER_BAR - 1) return;
  world.progress = world.judge.barOk ? world.progress + 1 : 0;
  world.judge.barOk = true;
  events.push(progressEvent(world, level));
  if (world.progress >= score.goalBars) completeLevel(world, level, events);
}
