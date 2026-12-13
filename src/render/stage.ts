import { Application } from "pixi.js";
import type { GameEvent } from "../core";
import { PulseSquare } from "./pulse-square";

export class Stage {
  private readonly app = new Application();
  private readonly square = new PulseSquare();

  async init(host: HTMLElement): Promise<void> {
    await this.app.init({ background: 0x0f172a, resizeTo: host, antialias: true });
    host.appendChild(this.app.canvas);
    this.app.stage.addChild(this.square.view);
    this.app.ticker.add((ticker) => {
      this.square.view.position.set(this.app.screen.width / 2, this.app.screen.height / 2);
      this.square.update(ticker.deltaMS / 1000);
    });
  }

  handle(events: readonly GameEvent[]): void {
    this.square.handle(events);
  }
}
