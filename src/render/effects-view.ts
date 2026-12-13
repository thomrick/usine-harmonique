import { Container, Graphics } from "pixi.js";
import { cellCenter, type Layout } from "./layout";

interface Ripple {
  readonly g: Graphics;
  x: number;
  y: number;
  color: number;
  life: number;
  duration: number;
  radius: number;
  active: boolean;
}

/** Ondes circulaires (pool réutilisé) déclenchées par les événements musicaux. */
export class EffectsView {
  readonly view = new Container();
  private readonly ripples: Ripple[] = [];

  /** `radius` en fraction de case. */
  spawn(x: number, y: number, color: number, radius = 0.6, duration = 0.45): void {
    const ripple = this.ripples.find((r) => !r.active) ?? this.create();
    ripple.x = x;
    ripple.y = y;
    ripple.color = color;
    ripple.radius = radius;
    ripple.duration = duration;
    ripple.life = 0;
    ripple.active = true;
    ripple.g.visible = true;
  }

  private create(): Ripple {
    const ripple: Ripple = { g: new Graphics(), x: 0, y: 0, color: 0, life: 0, duration: 1, radius: 1, active: false };
    this.ripples.push(ripple);
    this.view.addChild(ripple.g);
    return ripple;
  }

  update(dt: number, layout: Layout): void {
    for (const ripple of this.ripples) {
      if (!ripple.active) continue;
      ripple.life += dt;
      const t = ripple.life / ripple.duration;
      if (t >= 1) {
        ripple.active = false;
        ripple.g.visible = false;
        continue;
      }
      const c = cellCenter(layout, ripple.x, ripple.y);
      const radius = layout.cell * ripple.radius * (0.4 + 0.6 * t);
      ripple.g.clear().circle(0, 0, radius).stroke({ width: 3 * (1 - t) + 1, color: ripple.color, alpha: 1 - t });
      ripple.g.position.set(c.x, c.y);
    }
  }

  clear(): void {
    for (const ripple of this.ripples) {
      ripple.active = false;
      ripple.g.visible = false;
    }
  }
}
