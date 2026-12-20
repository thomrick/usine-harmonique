import type { Container } from "pixi.js";
import type { World } from "../core";

const MIN_ZOOM = 0.12;
const MAX_ZOOM = 2.5;

/**
 * Caméra 2D : point du monde visé au centre de l'écran et facteur de zoom.
 * Elle ne fait que placer le conteneur du monde ; la grille est dessinée une seule fois.
 */
export class Camera {
  private x = 0;
  private y = 0;
  private zoom = 1;

  constructor(private readonly bounds: { readonly width: number; readonly height: number }) {}

  lookAt(x: number, y: number, zoom = this.zoom): void {
    this.zoom = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    this.x = x;
    this.y = y;
    this.clampToBounds();
  }

  /** Zoom de `factor` en gardant fixe le point du monde sous (screenX, screenY). */
  zoomAt(screenX: number, screenY: number, factor: number, screenW: number, screenH: number): void {
    const before = this.toWorld(screenX, screenY, screenW, screenH);
    this.zoom = clamp(this.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    const after = this.toWorld(screenX, screenY, screenW, screenH);
    this.x += before.x - after.x;
    this.y += before.y - after.y;
    this.clampToBounds();
  }

  /** Déplace la vue de (dx, dy) pixels écran. */
  panBy(dx: number, dy: number): void {
    this.x -= dx / this.zoom;
    this.y -= dy / this.zoom;
    this.clampToBounds();
  }

  apply(world: Container, screenW: number, screenH: number): void {
    world.scale.set(this.zoom);
    world.position.set(Math.round(screenW / 2 - this.x * this.zoom), Math.round(screenH / 2 - this.y * this.zoom));
  }

  private toWorld(screenX: number, screenY: number, screenW: number, screenH: number): { x: number; y: number } {
    return { x: this.x + (screenX - screenW / 2) / this.zoom, y: this.y + (screenY - screenH / 2) / this.zoom };
  }

  /** Le centre de la vue reste sur la carte. */
  private clampToBounds(): void {
    this.x = clamp(this.x, 0, this.bounds.width);
    this.y = clamp(this.y, 0, this.bounds.height);
  }
}

/**
 * Cadrage de départ, autour du bloc central : tous les gisements entre la partition et la barre
 * d'outils sur un grand écran ; sur un téléphone, des cases encore assez grandes pour le doigt.
 */
export function frameWorld(camera: Camera, world: World, cell: number, screen: { readonly width: number; readonly height: number }): void {
  const hub = world.hub;
  const focus = hub ? { x: hub.x + hub.size / 2, y: hub.y + hub.size / 2 } : { x: world.width / 2, y: world.height / 2 };
  const fit = Math.min(screen.width, screen.height) / (34 * cell);
  camera.lookAt(focus.x * cell, (focus.y - 1) * cell, Math.min(0.75, Math.max(0.45, fit)));
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
