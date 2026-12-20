import type { Vec2 } from "../core";
import type { Camera } from "./camera";

/** Pointeur traduit en case de la carte (souris ou doigt). */
export interface CellPointerEvent {
  readonly phase: "down" | "move" | "up";
  readonly cell: Vec2 | null;
  readonly button: number;
}

export type Phase = "down" | "move" | "up";

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Délai pendant lequel un premier doigt attend un éventuel second doigt avant de poser (ms). */
const HOLD_MS = 120;
/** Au-delà de ce déplacement (pixels écran), le doigt n'est plus un simple toucher. */
const MOVE_SLOP = 8;

/**
 * Gestes tactiles sur la carte :
 * - un doigt : poser, tracer (transmis à `forward`, comme la souris), ou déplacer la vue si
 *   `oneFingerPan()` (outil Régler) — un simple toucher est alors transmis comme un clic ;
 * - deux doigts : déplacer la vue (milieu des doigts) et zoomer (pincement), sans rien poser.
 * Le premier doigt est retenu un court instant : si un second arrive, c'est un geste de caméra.
 */
export class TouchGestures {
  private readonly touches = new Map<number, Point>();
  private pending: { id: number; at: Point; timer: number } | null = null;
  /** Doigt qui pose / trace. */
  private drawing: number | null = null;
  /** Doigt qui déplace la vue (un seul doigt, outil Régler). */
  private panning: number | null = null;
  private gesture: { mid: Point; spread: number } | null = null;

  constructor(
    private readonly camera: Camera,
    private readonly screen: () => { readonly width: number; readonly height: number },
    private readonly forward: (phase: Phase, at: Point) => void,
    private readonly oneFingerPan: () => boolean,
  ) {}

  handle(phase: Phase, id: number, at: Point): void {
    if (phase === "down") this.down(id, at);
    else if (phase === "move") this.move(id, at);
    else this.up(id, at);
  }

  private down(id: number, at: Point): void {
    this.touches.set(id, at);
    if (this.touches.size === 1) {
      this.pending = { id, at, timer: window.setTimeout(() => this.expire(), HOLD_MS) };
      return;
    }
    // Deuxième doigt : abandon de la pose en attente ou fin du tracé commencé, puis geste de caméra.
    this.cancelPending();
    if (this.drawing !== null) this.forward("up", this.touches.get(this.drawing) ?? at);
    this.drawing = null;
    this.panning = null;
    this.gesture = this.measure();
  }

  private move(id: number, at: Point): void {
    const before = this.touches.get(id);
    if (!before) return;
    this.touches.set(id, at);
    if (this.pending?.id === id && distance(at, this.pending.at) > MOVE_SLOP) {
      if (this.oneFingerPan()) {
        this.cancelPending();
        this.panning = id;
      } else this.startDrawing();
    }
    if (this.drawing === id) this.forward("move", at);
    else if (this.panning === id) this.camera.panBy(at.x - before.x, at.y - before.y);
    else if (this.gesture && this.touches.size >= 2) {
      const next = this.measure();
      const { width, height } = this.screen();
      this.camera.panBy(next.mid.x - this.gesture.mid.x, next.mid.y - this.gesture.mid.y);
      if (this.gesture.spread > 0 && next.spread > 0) this.camera.zoomAt(next.mid.x, next.mid.y, next.spread / this.gesture.spread, width, height);
      this.gesture = next;
    }
  }

  private up(id: number, at: Point): void {
    if (this.pending?.id === id) {
      // Simple toucher : un clic à l'endroit touché.
      this.cancelPending();
      if (!this.gesture) {
        this.forward("down", at);
        this.forward("up", at);
      }
    } else if (this.drawing === id) {
      this.forward("up", at);
      this.drawing = null;
    }
    if (this.panning === id) this.panning = null;
    this.touches.delete(id);
    if (this.touches.size < 2) this.gesture = null;
  }

  /** Le doigt reste seul assez longtemps : la pose commence (sauf outil Régler, qui attend). */
  private expire(): void {
    if (this.pending && !this.oneFingerPan()) this.startDrawing();
  }

  private startDrawing(): void {
    const pending = this.pending;
    if (!pending) return;
    this.cancelPending();
    this.drawing = pending.id;
    this.forward("down", pending.at);
  }

  private cancelPending(): void {
    if (this.pending) window.clearTimeout(this.pending.timer);
    this.pending = null;
  }

  /** Milieu et écartement des deux premiers doigts. */
  private measure(): { mid: Point; spread: number } {
    const [a, b] = [...this.touches.values()];
    if (!a || !b) return { mid: a ?? { x: 0, y: 0 }, spread: 0 };
    return { mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, spread: distance(a, b) };
  }
}

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
