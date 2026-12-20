import { Container, Graphics, Text } from "pixi.js";
import { hubSlots, isSlotOpen, type HubSpec, type LevelDefinition, type World } from "../core";
import type { Layout } from "./layout";
import { COLORS, noteColor } from "./palette";
import { shapePath } from "./shapes";

/**
 * Bloc central : emplacements de Collecteur (ouverts ou verrouillés), demande du niveau
 * (forme, couleur de la note) et progression. Suit les événements, au temps audible.
 */
export class HubView {
  readonly view = new Container();
  private readonly base = new Graphics();
  private readonly glow = new Graphics();
  private readonly icon = new Graphics();
  private readonly count = new Text({ text: "", style: { fill: COLORS.text, fontSize: 30, fontFamily: "system-ui", fontWeight: "700" } });
  private readonly title = new Text({ text: "", style: { fill: COLORS.text, fontSize: 15, fontFamily: "system-ui", fontWeight: "600", align: "center" } });
  private energy = 0;
  private level: LevelDefinition | null;
  private progress = 0;
  /** Temps en cours dans la mesure (0 = temps 1), pour éclairer le pas attendu d'un motif. */
  private beatInBar = 0;

  constructor(
    private readonly world: World,
    private readonly hub: HubSpec,
    private readonly layout: Layout,
  ) {
    for (const text of [this.count, this.title]) {
      text.anchor.set(0.5);
      text.resolution = 3;
    }
    this.view.addChild(this.glow, this.base, this.icon, this.count, this.title);
    this.level = world.levels[world.levelIndex] ?? null;
    this.progress = world.progress;
    this.drawBase();
    this.refresh();
  }

  setProgress(progress: number): void {
    this.progress = progress;
    this.refresh();
  }

  /** Le niveau `nextLevelId` commence (absent : écoute libre). */
  nextLevel(nextLevelId: string | undefined): void {
    this.level = this.world.levels.find((l) => l.id === nextLevelId) ?? null;
    this.progress = 0;
    this.refresh();
  }

  /** Une particule vient d'être livrée. */
  pulse(): void {
    this.energy = 1;
  }

  beat(beatInBar: number, isDownbeat: boolean): void {
    this.beatInBar = beatInBar;
    if (this.level?.pattern !== undefined) this.refresh();
    this.energy = Math.max(this.energy, isDownbeat ? 0.6 : 0.3);
  }

  update(dt: number): void {
    this.energy *= Math.exp(-5 * dt);
    this.glow.alpha = 0.15 + 0.85 * this.energy;
  }

  private drawBase(): void {
    const { cell } = this.layout;
    const { hub } = this;
    const [x, y, size] = [hub.x * cell, hub.y * cell, hub.size * cell];
    this.glow.clear().roundRect(x - 8, y - 8, size + 16, size + 16, cell * 0.5).stroke({ width: 6, color: COLORS.hubBorder });
    const g = this.base.clear();
    g.roundRect(x + 4, y + 4, size - 8, size - 8, cell * 0.4).fill(COLORS.hub).stroke({ width: 3, color: COLORS.hubBorder });
    for (const { x: sx, y: sy, slot } of hubSlots(hub)) {
      const open = isSlotOpen(hub, this.world.openSlotsPerSide, slot);
      const inset = cell * 0.18;
      g.roundRect(sx * cell + inset, sy * cell + inset, cell - 2 * inset, cell - 2 * inset, cell * 0.12);
      if (open) g.stroke({ width: 2, color: COLORS.slotOpen, alpha: 0.6 });
      else g.fill({ color: COLORS.slotLocked, alpha: 0.7 });
    }
  }

  private refresh(): void {
    const { cell } = this.layout;
    const cx = (this.hub.x + this.hub.size / 2) * cell;
    const cy = (this.hub.y + this.hub.size / 2) * cell;
    const level = this.level;
    this.icon.clear();
    if (!level) {
      this.count.text = "♪";
      this.title.text = "Écoute libre";
    } else if (level.pattern !== undefined) {
      // Motif : chaque pas en petit, celui du temps en cours de la mesure en pleine lumière.
      const color = noteColor(0, this.world.scale.intervals.length);
      const steps = level.pattern;
      steps.forEach((step, i) => {
        const alpha = i === this.beatInBar % steps.length ? 1 : 0.3;
        const sx = cx + (i - (steps.length - 1) / 2) * cell * 2.4;
        step.forEach((shape, j) => {
          shapePath(this.icon, shape, sx + (j - (step.length - 1) / 2) * cell, cy - cell * 1.2, cell * 0.4).fill({ color, alpha });
        });
      });
      this.count.text = `${this.progress} / ${level.target}`;
      this.title.text = level.name;
    } else {
      const note = level.expectedNote ?? 0;
      shapePath(this.icon, level.shape, cx, cy - cell * 1.2, cell * 0.9).fill(noteColor(note, this.world.scale.intervals.length));
      this.count.text = `${this.progress} / ${level.target}`;
      this.title.text = level.name;
    }
    this.count.position.set(cx, cy + cell * 0.6);
    this.title.position.set(cx, cy + cell * 1.7);
  }
}
