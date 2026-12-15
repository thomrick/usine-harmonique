import { Application, type FederatedPointerEvent } from "pixi.js";
import { machineAt, splitDirection, type GameEvent, type Vec2, type World } from "../core";
import { EffectsView } from "./effects-view";
import { GridView } from "./grid-view";
import { LabelView } from "./label-view";
import { computeLayout, pixelToCell, type Layout } from "./layout";
import { MachineView } from "./machine-view";
import { COLORS, degreeColor } from "./palette";
import { PreviewView, type Preview } from "./preview-view";
import { directionOffset } from "./shapes";
import { TokenView } from "./token-view";

export interface CellPointerEvent {
  readonly phase: "down" | "move" | "up";
  readonly cell: Vec2 | null;
  readonly button: number;
}

/**
 * Scène PixiJS : lit l'état du monde pour les machines et rejoue les événements
 * (au temps audible) pour les particules, interpolées entre deux ticks.
 */
export class Stage {
  private readonly app = new Application();
  private readonly grid: GridView;
  private readonly machines: MachineView;
  private readonly tokens: TokenView;
  private readonly effects = new EffectsView();
  private readonly labels = new LabelView();
  private readonly preview = new PreviewView();
  private layout: Layout = { cell: 1, originX: 0, originY: 0 };
  private screenKey = "";
  private reservedRight = 0;
  private lastTickAt = Number.NEGATIVE_INFINITY;
  private pointerListener: ((event: CellPointerEvent) => void) | null = null;

  constructor(
    private readonly world: World,
    private readonly tickSeconds: number,
  ) {
    this.grid = new GridView(world);
    this.machines = new MachineView(world);
    this.tokens = new TokenView(world.scale.intervals.length);
  }

  async init(host: HTMLElement): Promise<void> {
    await this.app.init({ background: COLORS.background, resizeTo: host, antialias: true, autoDensity: true, resolution: window.devicePixelRatio });
    host.appendChild(this.app.canvas);
    this.app.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    this.app.stage.addChild(this.grid.view, this.machines.view, this.preview.view, this.tokens.view, this.effects.view, this.labels.view);
    this.setupPointer();
    this.app.ticker.add((ticker) => this.frame(ticker.deltaMS / 1000));
  }

  /** Appelé au moment où les sons du tick sont entendus. */
  handle(events: readonly GameEvent[]): void {
    this.lastTickAt = performance.now();
    this.tokens.beginTick();
    for (const event of events) {
      this.tokens.handle(event);
      switch (event.type) {
        case "BEAT":
          this.grid.beat(event.isDownbeat);
          break;
        case "SPAWN":
          this.effects.spawn(event.x, event.y, degreeColor(event.token.degree), 0.45);
          break;
        case "TRANSPOSE":
          this.effects.spawn(event.x, event.y, COLORS.transposerAccent, 0.6);
          break;
        case "SPLIT":
          this.effects.spawn(event.x, event.y, COLORS.splitterAccent, 0.4, 0.3);
          this.machines.setSplit(event.x, event.y, event.side);
          break;
        case "FUSE":
          this.effects.spawn(event.x, event.y, COLORS.mergerAccent, 1, 0.7);
          break;
        case "FUSE_FAIL":
          this.effects.spawn(event.x, event.y, COLORS.fail, 0.8, 0.5);
          break;
        case "ECHO":
          this.effects.spawn(event.x, event.y, COLORS.looperAccent, 0.6, 0.4);
          break;
        case "FUSE_OFFSET":
          this.showOffset(event.x, event.y, event.side, event.ticks);
          break;
        case "COLLECT_SUCCESS":
          this.effects.spawn(event.x, event.y, degreeColor(event.token.degree), 1.1, 0.9);
          this.machines.setProgress(event.x, event.y, event.progress, event.echoes);
          break;
        case "COLLECT_FAIL":
          this.effects.spawn(event.x, event.y, COLORS.fail, 0.9, 0.6);
          this.machines.setProgress(event.x, event.y, 0);
          break;
        case "BLOCKED":
          if (!this.tokens.has(event.token.id)) this.effects.spawn(event.x, event.y, COLORS.blocked, 0.4, 0.25);
          break;
        case "MOVE":
        case "LEVEL_COMPLETE":
          break;
      }
    }
  }

  /** « +N » à côté de l'entrée du Fusionneur dont la branche doit être rallongée. */
  private showOffset(x: number, y: number, side: "LEFT" | "RIGHT", ticks: number): void {
    const merger = machineAt(this.world, x, y);
    if (merger?.kind !== "merger") return;
    const { dx, dy } = directionOffset(splitDirection(merger.dir, side));
    this.labels.spawn(x + dx * 0.55, y + dy * 0.55, `+${ticks}`, COLORS.blocked);
  }

  /** Largeur (px) du panneau d'objectifs à droite, que la grille ne doit pas recouvrir. */
  setReservedRight(px: number): void {
    this.reservedRight = Math.max(0, Math.round(px));
  }

  removeToken(id: string): void {
    this.tokens.remove(id);
  }

  reset(): void {
    this.tokens.clear();
    this.effects.clear();
    this.labels.clear();
    this.machines.resetProgress();
    this.lastTickAt = Number.NEGATIVE_INFINITY;
  }

  setPreview(preview: Preview | null): void {
    this.preview.set(preview, this.layout);
  }

  onPointer(listener: (event: CellPointerEvent) => void): void {
    this.pointerListener = listener;
  }

  private setupPointer(): void {
    const stage = this.app.stage;
    stage.eventMode = "static";
    stage.hitArea = this.app.screen;
    const emit = (phase: CellPointerEvent["phase"]) => (e: FederatedPointerEvent) => {
      const cell = pixelToCell(this.layout, e.global.x, e.global.y, this.world);
      this.pointerListener?.({ phase, cell, button: e.button });
    };
    stage.on("pointerdown", emit("down"));
    stage.on("pointermove", emit("move"));
    stage.on("pointerup", emit("up"));
    stage.on("pointerupoutside", emit("up"));
  }

  private frame(dt: number): void {
    const { width, height } = this.app.screen;
    const key = `${width}x${height}:${this.reservedRight}`;
    if (key !== this.screenKey) {
      this.screenKey = key;
      this.layout = computeLayout(width, height, this.world, this.reservedRight);
      this.grid.layout(this.layout);
      this.machines.setLayout(this.layout);
      this.preview.relayout(this.layout);
    }
    const progress = Math.min(1, (performance.now() - this.lastTickAt) / (this.tickSeconds * 1000));
    this.grid.update(dt);
    this.machines.update();
    this.tokens.update(this.layout, progress, dt);
    this.effects.update(dt, this.layout);
    this.labels.update(dt, this.layout);
  }
}
