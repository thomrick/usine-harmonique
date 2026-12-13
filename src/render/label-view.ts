import { Container, Text } from "pixi.js";
import { cellCenter, type Layout } from "./layout";

interface FloatingLabel {
  readonly text: Text;
  x: number;
  y: number;
  life: number;
  active: boolean;
}

const DURATION = 1.6;

/** Étiquettes flottantes (pool de Text) : écart de timing du Fusionneur, etc. */
export class LabelView {
  readonly view = new Container();
  private readonly labels: FloatingLabel[] = [];

  /** `x`, `y` en cases (fractionnaires acceptées). Une étiquette déjà affichée au même endroit est relancée. */
  spawn(x: number, y: number, message: string, color: number): void {
    const label =
      this.labels.find((l) => l.active && l.x === x && l.y === y) ?? this.labels.find((l) => !l.active) ?? this.create();
    label.text.text = message;
    label.text.style.fill = color;
    label.x = x;
    label.y = y;
    label.life = 0;
    label.active = true;
    label.text.visible = true;
  }

  update(dt: number, layout: Layout): void {
    for (const label of this.labels) {
      if (!label.active) continue;
      label.life += dt;
      const t = label.life / DURATION;
      if (t >= 1) {
        label.active = false;
        label.text.visible = false;
        continue;
      }
      const c = cellCenter(layout, label.x, label.y);
      const fontSize = Math.max(12, Math.round(layout.cell * 0.32));
      if (label.text.style.fontSize !== fontSize) label.text.style.fontSize = fontSize;
      label.text.position.set(c.x, c.y - layout.cell * 0.25 * t);
      label.text.alpha = t < 0.7 ? 1 : (1 - t) / 0.3;
    }
  }

  clear(): void {
    for (const label of this.labels) {
      label.active = false;
      label.text.visible = false;
    }
  }

  private create(): FloatingLabel {
    const text = new Text({ text: "", style: { fontFamily: "system-ui", fontWeight: "700", fontSize: 14, fill: 0xffffff } });
    text.anchor.set(0.5);
    const label: FloatingLabel = { text, x: 0, y: 0, life: 0, active: false };
    this.labels.push(label);
    this.view.addChild(text);
    return label;
  }
}
