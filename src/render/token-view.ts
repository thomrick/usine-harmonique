import { Container, Graphics } from "pixi.js";
import { isPitched, isSheet, type GameEvent, type ItemToken } from "../core";
import { cellCenter, type Layout } from "./layout";
import { COLORS, noteColor, tokenColor } from "./palette";
import { drawSheet, drawChordShape, drawTokenShape } from "./shapes";

type Fate = "alive" | "collected" | "rejected";

/** Un Accord est un peu plus gros qu'une note simple. */
const CHORD_SCALE = 1.3;

interface TokenSprite {
  readonly g: Graphics;
  token: ItemToken;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  spawning: boolean;
  fate: Fate;
  shake: number;
  flash: number;
}

/** Taille / aura selon l'octave : grave plus gros, brillant plus petit. */
const OCTAVE_SCALE: Readonly<Record<-1 | 0 | 1, number>> = { [-1]: 1.2, 0: 1, 1: 0.8 };

/**
 * Particules interpolées entre deux ticks : chaque sprite va de (from) à (to)
 * pendant la durée d'un tick (`progress` 0..1). Les Graphics sont recyclés.
 */
export class TokenView {
  readonly view = new Container();
  private readonly active = new Map<string, TokenSprite>();
  private readonly pool: Graphics[] = [];

  constructor(private readonly scaleLength: number) {}

  /** Début d'un tick : les déplacements précédents sont terminés. */
  beginTick(): void {
    for (const [id, sprite] of this.active) {
      if (sprite.fate !== "alive") {
        this.release(id);
        continue;
      }
      sprite.fromX = sprite.toX;
      sprite.fromY = sprite.toY;
      sprite.spawning = false;
    }
  }

  handle(event: GameEvent): void {
    switch (event.type) {
      case "SPAWN":
        this.acquire(event.token, event.x, event.y);
        break;
      case "MOVE": {
        const sprite = this.active.get(event.token.id);
        if (!sprite) break;
        sprite.toX = event.toX;
        sprite.toY = event.toY;
        break;
      }
      case "TRANSPOSE": {
        const sprite = this.active.get(event.token.id);
        if (!sprite) break;
        sprite.token = event.token;
        sprite.g.tint = tokenTint(event.token);
        sprite.flash = 1;
        break;
      }
      case "FUSE": {
        // Les deux notes se fondent dans le Fusionneur ; l'Accord y apparaît.
        for (const input of event.inputs) {
          const sprite = this.active.get(input.id);
          if (sprite) sprite.fate = "collected";
        }
        this.acquire(event.token, event.x, event.y);
        break;
      }
      case "ASSEMBLE": {
        for (const input of event.inputs) {
          const sprite = this.active.get(input.id);
          if (sprite) sprite.fate = "collected";
        }
        this.acquire(event.token, event.x, event.y);
        break;
      }
      case "ECHO":
        // La copie naît dans le Boucleur, puis le MOVE qui suit l'envoie sur sa droite.
        this.acquire(event.token, event.x, event.y);
        break;
      case "FUSE_FAIL": {
        const sprite = this.active.get(event.token.id);
        if (!sprite) break;
        sprite.fate = "rejected";
        sprite.g.tint = COLORS.fail;
        break;
      }
      case "PRINT": {
        const sprite = this.active.get(event.token.id);
        if (!sprite) break;
        sprite.token = event.token;
        paint(sprite.g, event.token, this.scaleLength);
        sprite.flash = 1;
        break;
      }
      case "STOCK":
      case "COLLECT": {
        const sprite = this.active.get(event.token.id);
        if (sprite) sprite.fate = "collected";
        break;
      }
      case "BLOCKED": {
        const sprite = this.active.get(event.token.id);
        if (sprite) sprite.shake = 1;
        break;
      }
      case "BEAT":
      case "PLAY":
      case "BAR_START":
      case "BAR_END":
      case "SPLIT":
      case "FUSE_OFFSET":
      case "GOAL_PROGRESS":
      case "SERIES_BREAK":
      case "LEVEL_COMPLETE":
        break;
    }
  }

  has(id: string): boolean {
    return this.active.has(id);
  }

  remove(id: string): void {
    this.release(id);
  }

  clear(): void {
    for (const id of [...this.active.keys()]) this.release(id);
  }

  update(layout: Layout, progress: number, dt: number): void {
    const base = layout.cell * 0.2;
    for (const sprite of this.active.values()) {
      sprite.shake *= Math.exp(-12 * dt);
      sprite.flash *= Math.exp(-8 * dt);
      const x = sprite.fromX + (sprite.toX - sprite.fromX) * progress;
      const y = sprite.fromY + (sprite.toY - sprite.fromY) * progress;
      const c = cellCenter(layout, x, y);
      const jitter = sprite.shake * layout.cell * 0.04 * Math.sin(performance.now() / 18);
      sprite.g.position.set(c.x + jitter, c.y);

      let scale = base * tokenScale(sprite.token) * (1 + 0.35 * sprite.flash);
      if (sprite.spawning) scale *= 0.3 + 0.7 * progress;
      if (sprite.fate !== "alive") scale *= 1 - 0.7 * progress;
      sprite.g.scale.set(scale);
      // Un écho est de plus en plus pâle.
      const echo = Math.max(0.4, 1 - 0.15 * (sprite.token.echo ?? 0));
      sprite.g.alpha = echo * (sprite.fate === "alive" ? 1 : 1 - progress);
    }
  }

  private acquire(token: ItemToken, x: number, y: number): void {
    this.release(token.id);
    const g = this.pool.pop() ?? new Graphics();
    paint(g, token, this.scaleLength);
    g.alpha = 1;
    g.visible = true;
    this.view.addChild(g);
    this.active.set(token.id, { g, token, fromX: x, fromY: y, toX: x, toY: y, spawning: true, fate: "alive", shake: 0, flash: 0 });
  }

  private release(id: string): void {
    const sprite = this.active.get(id);
    if (!sprite) return;
    this.active.delete(id);
    sprite.g.visible = false;
    this.view.removeChild(sprite.g);
    this.pool.push(sprite.g);
  }
}

/** Dessine une particule, en taille unitaire : une Note, un Accord, une Mesure ou une Portée et ce qui y est imprimé. */
function paint(g: Graphics, token: ItemToken, scaleLength: number): void {
  g.tint = 0xffffff;
  if (isSheet(token)) {
    drawSheet(g.clear(), token, 0, 0, 3.9, 1.9, 4);
  } else if (token.chordDegrees) {
    drawChordShape(g, token.shape, token.chordDegrees.map((n) => noteColor(n, scaleLength)));
  } else {
    drawTokenShape(g, token.shape);
    g.tint = tokenTint(token);
  }
}

const tokenScale = (token: ItemToken): number =>
  isSheet(token) ? 1 : OCTAVE_SCALE[token.octaveOffset] * (token.chordDegrees ? CHORD_SCALE : 1);

const tokenTint = (token: ItemToken): number => (isSheet(token) ? 0xffffff : tokenColor(token.shape, token.degree, isPitched(token.shape)));
