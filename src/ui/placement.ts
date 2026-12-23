import { directionBetween, type Direction, type Failure, type PlaceableKind, type Result, type Vec2 } from "../core";
import type { Toolbar, Tool } from "./toolbar";

export interface PointerInput {
  readonly phase: "down" | "move" | "up";
  readonly cell: Vec2 | null;
  readonly button: number;
}

/** Actions de jeu disponibles pour l'interface (branchées sur la simulation par main.ts). */
export interface PlacementActions {
  place(kind: PlaceableKind, x: number, y: number, dir: Direction): Result<unknown>;
  rotate(x: number, y: number): Result<unknown>;
  setDirection(x: number, y: number, dir: Direction): Result<unknown>;
  remove(x: number, y: number): Result<unknown>;
  /** Cadence suivante de la Source en (x, y). */
  cycleCadence(x: number, y: number): Result<unknown>;
  /** Décalage suivant (une croche de plus) de la Source en (x, y). */
  cycleOffset(x: number, y: number): Result<unknown>;
  /** Ouvre l'éditeur de la Porte en (x, y). */
  editGate(x: number, y: number): Result<unknown>;
  machineAt(x: number, y: number): { readonly kind: string; readonly dir?: Direction } | null;
}

export interface PreviewInput {
  readonly x: number;
  readonly y: number;
  readonly tool: Tool;
  readonly dir: Direction;
}

type Mode = "idle" | "place" | "erase";

/**
 * Traduit le pointeur en actions : clic = poser (ou tourner / remplacer),
 * glisser = tracer une ligne orientée, clic droit ou outil Supprimer = effacer.
 */
export class PlacementController {
  private mode: Mode = "idle";
  private last: Vec2 | null = null;
  private hover: Vec2 | null = null;
  /** Machine choisie avec l'outil Régler (au doigt). */
  private selected: Vec2 | null = null;
  private selectListener: ((cell: Vec2 | null) => void) | null = null;

  constructor(
    private readonly toolbar: Toolbar,
    private readonly actions: PlacementActions,
    private readonly onError: (failure: Failure) => void,
    private readonly onPreview: (preview: PreviewInput | null) => void,
  ) {
    toolbar.onChange(() => {
      if (toolbar.current.tool !== "select") this.select(null);
      this.emitPreview();
    });
    // Sur la machine survolée — C : cadence d'une Source ; V : son décalage ; E : programmer une Porte.
    const keys: Readonly<Record<string, (x: number, y: number) => Result<unknown>>> = {
      c: (x, y) => this.actions.cycleCadence(x, y),
      v: (x, y) => this.actions.cycleOffset(x, y),
      e: (x, y) => this.actions.editGate(x, y),
    };
    window.addEventListener("keydown", (e) => {
      const action = keys[e.key.toLowerCase()];
      if (e.target instanceof HTMLInputElement || e.repeat || !action || !this.hover) return;
      this.report(action(this.hover.x, this.hover.y));
    });
  }

  /** Machine choisie (outil Régler) : null quand le choix est abandonné. */
  onSelect(listener: (cell: Vec2 | null) => void): void {
    this.selectListener = listener;
  }

  select(cell: Vec2 | null): void {
    this.selected = cell;
    this.selectListener?.(cell);
    this.emitPreview();
  }

  pointer(input: PointerInput): void {
    this.hover = input.cell;
    if (input.phase === "up") {
      this.mode = "idle";
      this.last = null;
    } else if (input.phase === "down" && input.cell) {
      this.down(input.cell, input.button);
    } else if (input.phase === "move" && input.cell) {
      this.drag(input.cell);
    }
    this.emitPreview();
  }

  private down(cell: Vec2, button: number): void {
    const { tool, dir } = this.toolbar.current;
    this.last = cell;
    if (tool === "select") {
      this.select(this.actions.machineAt(cell.x, cell.y) ? cell : null);
      return;
    }
    if (button === 2 || tool === "delete") {
      this.mode = "erase";
      this.report(this.actions.remove(cell.x, cell.y));
      return;
    }
    if (button !== 0) return;
    this.mode = "place";
    const existing = this.actions.machineAt(cell.x, cell.y);
    if (!existing) {
      this.report(this.actions.place(tool, cell.x, cell.y, dir));
    } else if (existing.kind === tool) {
      // Le Collecteur n'a pas d'orientation : recliquer dessus ne fait rien.
      if (existing.dir !== undefined) this.report(this.actions.rotate(cell.x, cell.y));
    } else if (existing.dir !== undefined) {
      this.replace(tool, cell, existing.dir);
    } else {
      this.report(this.actions.place(tool, cell.x, cell.y, dir));
    }
  }

  private drag(cell: Vec2): void {
    if (this.mode === "idle") return;
    // Le pointeur peut sauter plusieurs cases entre deux événements : on parcourt le trajet case par case.
    for (const step of pathBetween(this.last ?? cell, cell)) this.dragStep(step);
  }

  private dragStep(cell: Vec2): void {
    if (this.last && this.last.x === cell.x && this.last.y === cell.y) return;
    if (this.mode === "erase") {
      this.actions.remove(cell.x, cell.y);
      this.last = cell;
      return;
    }
    const { tool } = this.toolbar.current;
    if (tool === "delete" || tool === "select") return;
    const dir = this.last ? directionBetween(this.last, cell) : null;
    if (dir && this.last && this.actions.machineAt(this.last.x, this.last.y)?.kind === tool) {
      this.actions.setDirection(this.last.x, this.last.y, dir);
    }
    if (dir) this.toolbar.setDirection(dir);
    const placeDir = dir ?? this.toolbar.current.dir;
    const existing = this.actions.machineAt(cell.x, cell.y);
    if (!existing) this.actions.place(tool, cell.x, cell.y, placeDir);
    else if (existing.kind === tool) this.actions.setDirection(cell.x, cell.y, placeDir);
    this.last = cell;
  }

  private replace(kind: PlaceableKind, cell: Vec2, dir: Direction): void {
    const removed = this.actions.remove(cell.x, cell.y);
    if (!removed.ok) return this.onError(removed);
    this.report(this.actions.place(kind, cell.x, cell.y, dir));
  }

  private report(result: Result<unknown>): void {
    if (!result.ok) this.onError(result);
  }

  private emitPreview(): void {
    const { tool, dir } = this.toolbar.current;
    const at = tool === "select" ? this.selected : this.hover;
    this.onPreview(at ? { x: at.x, y: at.y, tool, dir } : null);
  }
}

/** Cases traversées de `from` (exclue) à `to` (incluse) : horizontalement d'abord, puis verticalement. */
function pathBetween(from: Vec2, to: Vec2): Vec2[] {
  const path: Vec2[] = [];
  let { x, y } = from;
  while (x !== to.x) {
    x += Math.sign(to.x - x);
    path.push({ x, y });
  }
  while (y !== to.y) {
    y += Math.sign(to.y - y);
    path.push({ x, y });
  }
  return path;
}
