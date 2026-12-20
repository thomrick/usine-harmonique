import { Application, Container, type FederatedPointerEvent } from "pixi.js";
import { isPitched, machineAt, splitDirection, type GameEvent, type MusicNoteToken, type Vec2, type World } from "../core";
import { Camera } from "./camera";
import { CameraControls } from "./camera-controls";
import { EffectsView } from "./effects-view";
import { GridView } from "./grid-view";
import { HubView } from "./hub-view";
import { LabelView } from "./label-view";
import { pointToCell, WORLD_LAYOUT } from "./layout";
import { MachineView } from "./machine-view";
import { COLORS, tokenColor } from "./palette";
import { PreviewView, type Preview } from "./preview-view";
import { SourceLabels } from "./source-labels";
import { directionOffset } from "./shapes";
import { TokenView } from "./token-view";
import { TouchGestures, type CellPointerEvent } from "./touch-gestures";

/**
 * Scène PixiJS : la carte est dessinée une fois dans le repère du monde, et la caméra
 * (molette : zoom ; clic molette, Maj + glisser, WASD / flèches : déplacement) place ce repère.
 * Les machines suivent l'état du monde ; les particules rejouent les événements au temps audible.
 */
export class Stage {
  private readonly app = new Application();
  private readonly scene = new Container();
  private readonly layout = WORLD_LAYOUT;
  private readonly camera: Camera;
  private readonly grid: GridView;
  private readonly hub: HubView | null;
  private readonly machines: MachineView;
  private readonly tokens: TokenView;
  private readonly effects = new EffectsView();
  private readonly labels = new LabelView();
  private readonly sourceLabels: SourceLabels;
  private readonly preview = new PreviewView();
  private controls: CameraControls | null = null;
  private lastTickAt = Number.NEGATIVE_INFINITY;
  private pointerListener: ((event: CellPointerEvent) => void) | null = null;
  /** Un doigt déplace-t-il la vue (outil Régler) ? */
  private oneFingerPan = false;

  constructor(
    private readonly world: World,
    private readonly tickSeconds: number,
  ) {
    const { cell } = this.layout;
    this.camera = new Camera({ width: world.width * cell, height: world.height * cell });
    this.grid = new GridView(world, this.layout);
    this.hub = world.hub ? new HubView(world, world.hub, this.layout) : null;
    this.machines = new MachineView(world, this.layout);
    this.sourceLabels = new SourceLabels(world, this.layout);
    this.tokens = new TokenView(world.scale.intervals.length);
    const focus = world.hub ? { x: world.hub.x + world.hub.size / 2, y: world.hub.y + world.hub.size / 2 } : { x: world.width / 2, y: world.height / 2 };
    // Assez large pour voir tous les gisements entre la partition (en haut) et la barre d'outils.
    this.camera.lookAt(focus.x * cell, (focus.y - 1) * cell, 0.75);
  }

  async init(host: HTMLElement): Promise<void> {
    await this.app.init({ background: COLORS.background, resizeTo: host, antialias: true, autoDensity: true, resolution: window.devicePixelRatio });
    host.appendChild(this.app.canvas);
    this.app.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    this.scene.addChild(this.grid.view);
    if (this.hub) this.scene.addChild(this.hub.view);
    this.scene.addChild(this.machines.view, this.sourceLabels.view, this.preview.view, this.tokens.view, this.effects.view, this.labels.view);
    this.app.stage.addChild(this.scene);
    this.controls = new CameraControls(this.camera, this.app.canvas, () => this.app.screen);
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
          this.hub?.beat(event.isDownbeat);
          break;
        case "SPAWN":
          this.effects.spawn(event.x, event.y, colorOf(event.token), 0.45);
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
        case "COLLECT":
          this.effects.spawn(event.x, event.y, colorOf(event.token), 0.6, 0.4);
          break;
        case "PLAY":
          this.effects.spawn(event.x, event.y, event.late ? COLORS.blocked : colorOf(event.token), 1.1, 0.9);
          this.hub?.pulse();
          break;
        case "SCORE_MISS":
          this.hub?.flashMiss();
          break;
        case "DROP":
          this.effects.spawn(event.x, event.y, COLORS.gateAccent, 0.35, 0.25);
          break;
        case "HARMONIZE":
          this.effects.spawn(event.x, event.y, COLORS.harmonizerAccent, 0.6, 0.4);
          break;
        case "GOAL_PROGRESS":
          this.hub?.setProgress(event.progress);
          break;
        case "LEVEL_COMPLETE":
          this.hub?.nextLevel(event.nextLevelId);
          break;
        case "BLOCKED":
          if (!this.tokens.has(event.token.id)) this.effects.spawn(event.x, event.y, COLORS.blocked, 0.4, 0.25);
          break;
        case "MOVE":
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

  removeToken(id: string): void {
    this.tokens.remove(id);
  }

  setPreview(preview: Preview | null): void {
    this.preview.set(preview, this.layout);
  }

  onPointer(listener: (event: CellPointerEvent) => void): void {
    this.pointerListener = listener;
  }

  /** Au doigt : un doigt déplace la vue au lieu de tracer (un toucher reste un clic). */
  setOneFingerPan(enabled: boolean): void {
    this.oneFingerPan = enabled;
  }

  private setupPointer(): void {
    const stage = this.app.stage;
    stage.eventMode = "static";
    stage.hitArea = this.app.screen;
    const cellAt = (at: { x: number; y: number }): Vec2 | null => {
      const local = this.scene.toLocal(at);
      return pointToCell(this.layout, local.x, local.y, this.world);
    };
    // Au doigt : gestes (un doigt pose, deux doigts déplacent et zooment).
    const touch = new TouchGestures(this.camera, () => this.app.screen, (phase, at) => this.pointerListener?.({ phase, cell: cellAt(at), button: 0 }), () => this.oneFingerPan);
    const emit = (phase: CellPointerEvent["phase"]) => (e: FederatedPointerEvent) => {
      if (e.pointerType === "touch") return touch.handle(phase, e.pointerId, { x: e.global.x, y: e.global.y });
      if (this.controls?.pointer(phase, e)) return;
      this.pointerListener?.({ phase, cell: cellAt(e.global), button: e.button });
    };
    stage.on("pointerdown", emit("down"));
    stage.on("pointermove", emit("move"));
    stage.on("pointerup", emit("up"));
    stage.on("pointerupoutside", emit("up"));
    stage.on("pointercancel", emit("up"));
    // Le pointeur quitte la carte (vers le HUD) : plus de case survolée.
    this.app.canvas.addEventListener("pointerleave", (e) => e.pointerType !== "touch" && this.pointerListener?.({ phase: "move", cell: null, button: -1 }));
  }

  private frame(dt: number): void {
    this.controls?.update(dt);
    const { width, height } = this.app.screen;
    this.camera.apply(this.scene, width, height);

    const progress = Math.min(1, (performance.now() - this.lastTickAt) / (this.tickSeconds * 1000));
    this.hub?.update(dt);
    this.machines.update();
    this.sourceLabels.update();
    this.tokens.update(this.layout, progress, dt);
    this.effects.update(dt, this.layout);
    this.labels.update(dt, this.layout);
  }
}

/** Couleur d'une particule : sa note, ou sa forme pour une percussion. */
const colorOf = (token: MusicNoteToken): number => tokenColor(token.shape, token.degree, isPitched(token.shape));

