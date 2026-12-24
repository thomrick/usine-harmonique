import { levelTarget, type LevelDefinition, type Quota, type Shape } from "../core";
import { levelText, t } from "../i18n";
import type { LevelGoal } from "./hud";

const SHAPE_GLYPHS: Readonly<Record<Shape, string>> = { circle: "●", square: "■", triangle: "▲", diamond: "◆", hexagon: "⬢" };

/** Couleur CSS d'une forme. */
export type ShapeCss = (shape: Shape) => string;

/** Symbole coloré d'une forme. */
export const glyph = (shape: Shape, css: ShapeCss): string => `<span class="note" style="--note:${css(shape)}">${SHAPE_GLYPHS[shape]}</span>`;

/** Une Mesure attendue : sa bande de 8 cases, Notes à leur place. */
const barStrip = (slots: readonly (Shape | null)[], css: ShapeCss): string =>
  `<span class="bar-strip">${slots
    .map((shape, i) => `<span class="bar-slot"><small>${i + 1}</small>${shape ? glyph(shape, css) : "·"}</span>`)
    .join("")}</span>`;

function quotaHtml(quota: Quota, css: ShapeCss): string {
  if (quota.kind === "bar") return `${quota.count} × ${barStrip(quota.slots, css)}`;
  if (quota.kind === "stave") return `${quota.count} × <span class="stave">${quota.bars.map((slots) => barStrip(slots, css)).join("")}</span>`;
  return `${quota.count} × ${glyph(quota.shape, css)} ${t().voices[quota.shape].toLowerCase()}`;
}

/** Objectif d'un niveau, tel qu'affiché par le HUD. */
export function goalOf(level: LevelDefinition, i: number, css: ShapeCss): LevelGoal {
  const { name, hint } = levelText(level.id);
  return {
    id: level.id,
    label: t().hud.level(i + 1, name),
    demandHtml: level.quotas.map((quota) => quotaHtml(quota, css)).join(", "),
    target: levelTarget(level),
    hint,
  };
}
