import {
  loopTicks,
  noteLabel,
  SHAPE_VOICES,
  shapeIndex,
  type LevelDefinition,
  type ScaleDefinition,
  type Shape,
} from "../core";
import type { LevelGoal } from "./hud";
import type { ScoreCell, ScoreRow } from "./score-panel";

export const SHAPE_GLYPHS: Readonly<Record<Shape, string>> = { circle: "●", square: "■", triangle: "▲", diamond: "◆", hexagon: "⬢" };

/** Couleur CSS d'une note (index absolu, null pour une percussion). */
export type NoteCss = (shape: Shape, index: number | null) => string;

const glyph = (shape: Shape, css: NoteCss): string =>
  `<span class="note" style="--note:${css(shape, null)}">${SHAPE_GLYPHS[shape]}</span>`;

/** Lignes de la partition d'un niveau (null : pas de partition). */
export function scoreRows(level: LevelDefinition | null, scale: ScaleDefinition, css: NoteCss): ScoreRow[] | null {
  const score = level?.score;
  if (!score) return null;
  return score.tracks.map(({ shape, notes }) => {
    const cells: (ScoreCell | null)[] = Array.from({ length: loopTicks(score) }, () => null);
    for (const note of notes) {
      const index = shapeIndex(shape, note.note, scale);
      const label = index === null ? SHAPE_VOICES[shape].label : (noteLabel(shape, index, scale) ?? note.note);
      cells[note.step % cells.length] = { color: css(shape, index), label };
    }
    return { glyph: glyph(shape, css), name: SHAPE_VOICES[shape].label, cells };
  });
}

/** Objectif d'un niveau, tel qu'affiché par le HUD. */
export function goalOf(level: LevelDefinition, i: number, css: NoteCss): LevelGoal {
  const shapes = [...new Set(level.score?.tracks.map((t) => t.shape) ?? [])];
  const voices = shapes.map((shape) => `${glyph(shape, css)} ${SHAPE_VOICES[shape].label.toLowerCase()}`).join(", ");
  return {
    id: level.id,
    label: `Niveau ${i + 1} : ${level.name}`,
    shapeHtml: voices,
    target: level.score?.goalBars ?? 0,
    ...(level.hint ? { hint: level.hint } : {}),
  };
}
