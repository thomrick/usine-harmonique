import { Application, Container, type FederatedPointerEvent } from "pixi.js";
import { isSheet, isPitched, machineAt, machineCells, splitDirection, type GameEvent, type ItemToken, type Vec2, type World } from "../core";
import { Camera, frameWorld } from "./camera";
import { CameraControls } from "./camera-controls";
import { EffectsView } from "./effects-view";
import { GridView } from "./grid-view";
import { HubView } from "./hub-view";
import { LabelView } from "./label-view";
import { pointToCell, WORLD_LAYOUT } from "./layout";
import { MachineView } from "./machine-view";
import { COLORS, tokenColor } from "./palette";
import { PreviewView, type Preview } from "./preview-view";
import { PrinterView } from "./printer-view";
import { ReceiverView } from "./receiver-view";
import { directionOffset } from "./shapes";
import { TokenView } from "./token-view";
import { bindTouch, TouchGestures, type CellPointerEvent } from "./touch-gestures";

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
  private readonly printers: PrinterView;
  private readonly receiver: ReceiverView | null;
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
    this.printers = new PrinterView(world, this.layout);
    this.receiver = world.hub ? new ReceiverView(world.hub, this.layout) : null;
    this.tokens = new TokenView(world.scale.intervals.length);
  }

  async init(host: HTMLElement): Promise<void> {
    await this.app.init({ background: COLORS.background, resizeTo: host, antialias: true, autoDensity: true, resolution: window.devicePixelRatio });
    host.appendChild(this.app.canvas);
    this.app.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    this.scene.addChild(this.grid.view);
    if (this.hub) this.scene.addChild(this.hub.view);
    if (this.receiver) this.scene.addChild(this.receiver.view);
    this.scene.addChild(this.machines.view, this.printers.view, this.preview.view, this.tokens.view, this.effects.view, this.labels.view);
    this.app.stage.addChild(this.scene);
    frameWorld(this.camera, this.world, this.layout.cell, this.app.screen);
    this.controls = new CameraControls(this.camera, this.app.canvas, () => this.app.screen);
    this.setupPointer();
    this.app.ticker.add((ticker) => this.frame(ticker.deltaMS / 1000));
  }

  /** Appelé au moment où les sons du tick sont entendus. */
  handle(events: readonly GameEvent[]): void {
    this.lastTickAt = performance.now();
    this.tokens.beginTick();
    this.printers.tick();
    this.receiver?.handle(events);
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
        case "ASSEMBLE":
          this.effects.spawn(event.x, event.y, COLORS.assemblerAccent, 1, 0.7);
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
          this.effects.spawn(event.x, event.y, colorOf(event.token), 1.1, 0.9);
          this.hub?.pulse();
          break;
        case "PRINT":
          for (const { x, y } of printerCellsAt(this.world, event.x, event.y)) this.effects.spawn(x, y, COLORS.printerAccent, 0.45, 0.3);
          break;
        case "GOAL_PROGRESS":
          this.hub?.setProgress(event.progress);
          break;
        case "SERIES_BREAK":
          this.effects.spawn(event.x, event.y, COLORS.fail, 1.3, 0.6);
          break;
        case "LEVEL_COMPLETE":
          this.hub?.nextLevel(event.nextLevelId);
          break;
        case "BLOCKED":
          if (!this.tokens.has(event.token.id)) this.effects.spawn(event.x, event.y, COLORS.blocked, 0.4, 0.25);
          break;
        case "MOVE":
        case "STOCK":
        case "BAR_START":
        case "BAR_END":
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
    // Au doigt : gestes (un doigt pose, deux doigts déplacent et zooment), lus directement sur le DOM :
    // PixiJS ne transmet pas `pointercancel`, et un doigt annulé par le navigateur resterait « posé ».
    const touch = new TouchGestures(this.camera, () => this.app.screen, (phase, at) => this.pointerListener?.({ phase, cell: cellAt(at), button: 0 }), () => this.oneFingerPan);
    bindTouch(this.app.canvas, touch);
    const emit = (phase: CellPointerEvent["phase"]) => (e: FederatedPointerEvent) => {
      if (e.pointerType === "touch") return;
      if (this.controls?.pointer(phase, e)) return;
      this.pointerListener?.({ phase, cell: cellAt(e.global), button: e.button });
    };
    stage.on("pointerdown", emit("down"));
    stage.on("pointermove", emit("move"));
    stage.on("pointerup", emit("up"));
    stage.on("pointerupoutside", emit("up"));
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
    this.printers.update();
    this.tokens.update(this.layout, progress, dt);
    this.effects.update(dt, this.layout);
    this.labels.update(dt, this.layout);
  }
}

/** Couleur d'une particule : sa note, sa forme pour une percussion, le papier pour une Mesure ou une Portée. */
const colorOf = (token: ItemToken): number => (isSheet(token) ? COLORS.bar : tokenColor(token.shape, token.degree, isPitched(token.shape)));

const printerCellsAt = (world: World, x: number, y: number): readonly Vec2[] => {
  const machine = machineAt(world, x, y);
  return machine?.kind === "printer" ? machineCells(machine) : [];
};
