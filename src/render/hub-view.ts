import { Container, Graphics, Text } from "pixi.js";
import { hubSlots, isSlotOpen, type HubSpec, type LevelDefinition, type Shape, type World } from "../core";
import type { Layout } from "./layout";
import { COLORS, noteColor } from "./palette";
import { shapePath } from "./shapes";

/**
 * Bloc central : emplacements de Collecteur (ouverts ou verrouillés), demande du niveau
 * (une colonne par part : forme ou combinaison, et compteur ; le motif au-dessus) et progression.
 * Suit les événements, au temps audible.
 */
export class HubView {
  readonly view = new Container();
  private readonly base = new Graphics();
  private readonly glow = new Graphics();
  private readonly icon = new Graphics();
  private readonly title = new Text({ text: "", style: { fill: COLORS.text, fontSize: 15, fontFamily: "system-ui", fontWeight: "600", align: "center" } });
  private energy = 0;
  private level: LevelDefinition | null;
  /** Compteurs affichés, un par part (créés à la demande, réutilisés). */
  private readonly counts: Text[] = [];
  private levelCounts: readonly number[];
  /** Temps en cours dans la mesure (0 = temps 1), pour éclairer le pas attendu d'un motif. */
  private beatInBar = 0;

  constructor(
    private readonly world: World,
    private readonly hub: HubSpec,
    private readonly layout: Layout,
  ) {
    this.title.anchor.set(0.5);
    this.title.resolution = 3;
    this.view.addChild(this.glow, this.base, this.icon, this.title);
    this.level = world.levels[world.levelIndex] ?? null;
    this.levelCounts = [...world.counts];
    this.drawBase();
    this.refresh();
  }

  /** Livraisons comptées par part (GOAL_PROGRESS). */
  setCounts(counts: readonly number[]): void {
    this.levelCounts = counts;
    this.refresh();
  }

  /** Le niveau `nextLevelId` commence (absent : écoute libre). */
  nextLevel(nextLevelId: string | undefined): void {
    this.level = this.world.levels.find((l) => l.id === nextLevelId) ?? null;
    this.levelCounts = [];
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
    for (const text of this.counts) text.visible = false;
    this.title.position.set(cx, cy + cell * 1.9);
    if (!level) {
      const text = this.countText(0);
      text.text = "♪";
      text.position.set(cx, cy);
      this.title.text = "Écoute libre";
      return;
    }
    this.title.text = level.name;
    const color = noteColor(0, this.world.scale.intervals.length);
    if (level.pattern !== undefined) {
      // Motif : chaque pas en petit, celui du temps en cours de la mesure en pleine lumière.
      const steps = level.pattern;
      steps.forEach((step, i) => {
        const alpha = i === this.beatInBar % steps.length ? 1 : 0.3;
        const sx = cx + (i - (steps.length - 1) / 2) * cell * 2;
        this.drawCombo(step, sx, cy - cell * 2.4, cell * 0.28, color, alpha);
      });
    }
    // Une colonne par part : sa forme (ou sa combinaison) et son compteur.
    level.quotas.forEach((quota, i) => {
      const x = cx + (i - (level.quotas.length - 1) / 2) * cell * 3;
      const size = quota.shapes.length > 1 ? cell * 0.4 : cell * 0.6;
      this.drawCombo(quota.shapes, x, cy - cell * 0.9, size, color, 1);
      const text = this.countText(i);
      text.text = `${Math.min(this.levelCounts[i] ?? 0, quota.count)} / ${quota.count}`;
      text.style.fontSize = level.quotas.length > 1 ? 24 : 30;
      text.position.set(x, cy + cell * 0.5);
    });
  }

  /** Formes d'une combinaison côte à côte, centrées sur (x, y). */
  private drawCombo(shapes: readonly Shape[], x: number, y: number, size: number, color: number, alpha: number): void {
    shapes.forEach((shape, j) => {
      shapePath(this.icon, shape, x + (j - (shapes.length - 1) / 2) * size * 2.4, y, size).fill({ color, alpha });
    });
  }

  /** Compteur `i`, créé à la demande puis réutilisé. */
  private countText(i: number): Text {
    let text = this.counts[i];
    if (!text) {
      text = new Text({ text: "", style: { fill: COLORS.text, fontSize: 30, fontFamily: "system-ui", fontWeight: "700" } });
      text.anchor.set(0.5);
      text.resolution = 3;
      this.counts[i] = text;
      this.view.addChild(text);
    }
    text.visible = true;
    return text;
  }
}
