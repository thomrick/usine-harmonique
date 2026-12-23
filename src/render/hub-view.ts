import { Container, Graphics, Text } from "pixi.js";
import { hubSlots, isSlotOpen, levelTarget, type HubSpec, type LevelDefinition, type World } from "../core";
import { levelText, onLocaleChange, t } from "../i18n";
import type { Layout } from "./layout";
import { COLORS } from "./palette";

const textStyle = (fontSize: number, fontWeight: "600" | "700") =>
  ({ fill: COLORS.text, fontSize, fontFamily: "system-ui", fontWeight, align: "center" }) as const;

/**
 * Bloc central : emplacements de Collecteur (ouverts ou verrouillés), nom du niveau et progression.
 * Pour une partition : une case par mesure juste à enchaîner, qui s'allument au fil de la série ;
 * le bloc rougit quand une note manque ou est en trop. Suit les événements, au temps audible.
 */
export class HubView {
  readonly view = new Container();
  private readonly base = new Graphics();
  private readonly glow = new Graphics();
  private readonly meter = new Graphics();
  private readonly title = new Text({ text: "", style: textStyle(15, "600") });
  private readonly count = new Text({ text: "", style: textStyle(26, "700") });
  private energy = 0;
  private miss = 0;
  private level: LevelDefinition | null;
  private progress: number;

  constructor(
    private readonly world: World,
    private readonly hub: HubSpec,
    private readonly layout: Layout,
  ) {
    for (const text of [this.title, this.count]) {
      text.anchor.set(0.5);
      text.resolution = 3;
    }
    this.view.addChild(this.glow, this.base, this.meter, this.title, this.count);
    this.level = world.levels[world.levelIndex] ?? null;
    this.progress = world.progress;
    this.drawBase();
    this.refresh();
    onLocaleChange(() => this.refresh());
  }

  /** Progression du niveau (GOAL_PROGRESS). */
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

  /** Le bloc joue une note. */
  pulse(): void {
    this.energy = 1;
  }

  /** Une note manque ou est en trop : la mesure est fausse. */
  flashMiss(): void {
    this.miss = 1;
  }

  beat(isDownbeat: boolean): void {
    this.energy = Math.max(this.energy, isDownbeat ? 0.6 : 0.3);
  }

  update(dt: number): void {
    this.energy *= Math.exp(-5 * dt);
    this.miss *= Math.exp(-6 * dt);
    this.glow.alpha = 0.15 + 0.85 * Math.max(this.energy, this.miss);
    this.glow.tint = this.miss > this.energy ? COLORS.fail : 0xffffff;
  }

  private drawBase(): void {
    const { cell } = this.layout;
    const { hub } = this;
    const [x, y, size] = [hub.x * cell, hub.y * cell, hub.size * cell];
    this.glow.clear().roundRect(x - 8, y - 8, size + 16, size + 16, cell * 0.5).stroke({ width: 6, color: 0xffffff });
    this.glow.tint = COLORS.hubBorder;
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
    this.meter.clear();
    this.title.position.set(cx, cy - cell * 1.6);
    this.count.position.set(cx, cy + cell * 1.4);
    if (!level) {
      this.title.text = "Veilleuse";
      this.count.text = `♪ ${t().freePlay}`;
      return;
    }
    const target = levelTarget(level);
    this.title.text = levelText(level.id).name;
    this.count.text = level.score ? t().bars(Math.min(this.progress, target), target) : `${this.progress} / ${target}`;
    if (!level.score) return;
    // Une case par mesure juste à enchaîner.
    const box = cell * 0.9;
    for (let i = 0; i < target; i++) {
      const x = cx + (i - (target - 1) / 2) * box * 1.3 - box / 2;
      const lit = i < this.progress;
      this.meter.roundRect(x, cy - box / 2, box, box, box * 0.2).fill({ color: lit ? 0x4ade80 : COLORS.slotLocked, alpha: lit ? 1 : 0.6 });
    }
  }
}
