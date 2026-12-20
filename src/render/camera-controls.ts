import type { FederatedPointerEvent } from "pixi.js";
import type { Camera } from "./camera";

/** Vitesse de déplacement au clavier, en pixels écran par seconde. */
const KEY_PAN_SPEED = 900;
const PAN_KEYS: Readonly<Record<string, readonly [number, number]>> = {
  KeyW: [0, 1], ArrowUp: [0, 1],
  KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [1, 0], ArrowLeft: [1, 0],
  KeyD: [-1, 0], ArrowRight: [-1, 0],
};

/**
 * Commandes de la caméra : molette ou pincement pour zoomer sous le curseur,
 * WASD / flèches, clic molette ou Maj + glisser pour se déplacer.
 */
export class CameraControls {
  private readonly keys = new Set<string>();
  private panning: { x: number; y: number } | null = null;

  constructor(
    private readonly camera: Camera,
    canvas: HTMLCanvasElement,
    screen: () => { readonly width: number; readonly height: number },
  ) {
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        // Pincement sur pavé tactile (ctrlKey) : deltas plus petits, même sens.
        const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
        const { width, height } = screen();
        camera.zoomAt(e.clientX - rect.left, e.clientY - rect.top, factor, width, height);
      },
      { passive: false },
    );
    window.addEventListener("keydown", (e) => {
      if (PAN_KEYS[e.code]) this.keys.add(e.code);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    window.addEventListener("blur", () => this.keys.clear());
  }

  /** Clic molette ou Maj + glisser : déplace la caméra. Renvoie true si l'événement est consommé. */
  pointer(phase: "down" | "move" | "up", e: FederatedPointerEvent): boolean {
    if (phase === "down" && (e.button === 1 || e.shiftKey)) {
      this.panning = { x: e.global.x, y: e.global.y };
      return true;
    }
    if (!this.panning) return false;
    if (phase === "up") this.panning = null;
    else {
      this.camera.panBy(e.global.x - this.panning.x, e.global.y - this.panning.y);
      this.panning = { x: e.global.x, y: e.global.y };
    }
    return true;
  }

  /** Déplacement continu tant qu'une touche de direction est enfoncée. */
  update(dt: number): void {
    let [dx, dy] = [0, 0];
    for (const code of this.keys) {
      const [kx, ky] = PAN_KEYS[code] ?? [0, 0];
      dx += kx;
      dy += ky;
    }
    if (dx || dy) this.camera.panBy(dx * KEY_PAN_SPEED * dt, dy * KEY_PAN_SPEED * dt);
  }
}
