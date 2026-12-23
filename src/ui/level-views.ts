import {
  loopTicks,
  shapeIndex,
  type LevelDefinition,
  type ScaleDefinition,
  type Shape,
} from "../core";
import { levelText, noteText, t } from "../i18n";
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
      cells[note.step % cells.length] = { color: css(shape, index), label: noteText(shape, index, scale) };
    }
    return { glyph: glyph(shape, css), name: t().voices[shape], cells };
  });
}

/** Objectif d'un niveau, tel qu'affiché par le HUD. */
export function goalOf(level: LevelDefinition, i: number, css: NoteCss): LevelGoal {
  const shapes = [...new Set(level.score?.tracks.map((t) => t.shape) ?? [])];
  const voices = shapes.map((shape) => `${glyph(shape, css)} ${t().voices[shape].toLowerCase()}`).join(", ");
  const { name, hint } = levelText(level.id);
  return {
    id: level.id,
    label: t().hud.level(i + 1, name),
    shapeHtml: voices,
    target: level.score?.goalBars ?? 0,
    hint,
  };
}
