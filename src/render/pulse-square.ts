import { Container, Graphics } from "pixi.js";
import type { GameEvent } from "../core";

const SIZE = 120;
const DECAY_PER_SECOND = 6;
const COLOR_BEAT = 0x7dd3fc;
const COLOR_DOWNBEAT = 0xf472b6;

/** Carré qui pulse sur chaque temps ; l'énergie décroît exponentiellement. */
export class PulseSquare {
  readonly view = new Container();
  private readonly shape = new Graphics();
  private energy = 0;

  constructor() {
    this.shape.rect(-SIZE / 2, -SIZE / 2, SIZE, SIZE).fill(0xffffff);
    this.shape.tint = COLOR_BEAT;
    this.view.addChild(this.shape);
  }

  handle(events: readonly GameEvent[]): void {
    for (const event of events) {
      if (event.type !== "BEAT") continue;
      this.energy = event.isDownbeat ? 1 : 0.55;
      this.shape.tint = event.isDownbeat ? COLOR_DOWNBEAT : COLOR_BEAT;
    }
  }

  update(deltaSeconds: number): void {
    this.energy *= Math.exp(-DECAY_PER_SECOND * deltaSeconds);
    const scale = 1 + 0.35 * this.energy;
    this.shape.scale.set(scale);
    this.shape.rotation = 0.08 * this.energy;
    this.shape.alpha = 0.6 + 0.4 * this.energy;
  }
}
