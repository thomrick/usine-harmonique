export type Direction = "UP" | "RIGHT" | "DOWN" | "LEFT";

export const DIRECTIONS: readonly Direction[] = ["UP", "RIGHT", "DOWN", "LEFT"];

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface GridSize {
  readonly width: number;
  readonly height: number;
}

const VECTORS: Readonly<Record<Direction, Vec2>> = {
  UP: { x: 0, y: -1 },
  RIGHT: { x: 1, y: 0 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
};

const CLOCKWISE: Readonly<Record<Direction, Direction>> = {
  UP: "RIGHT",
  RIGHT: "DOWN",
  DOWN: "LEFT",
  LEFT: "UP",
};

const OPPOSITE: Readonly<Record<Direction, Direction>> = {
  UP: "DOWN",
  RIGHT: "LEFT",
  DOWN: "UP",
  LEFT: "RIGHT",
};

export const directionVector = (dir: Direction): Vec2 => VECTORS[dir];
export const rotateClockwise = (dir: Direction): Direction => CLOCKWISE[dir];
export const rotateCounterClockwise = (dir: Direction): Direction => OPPOSITE[CLOCKWISE[dir]];
export const opposite = (dir: Direction): Direction => OPPOSITE[dir];

/** Direction d'une case vers une case adjacente, ou null si elles ne se touchent pas. */
export function directionBetween(from: Vec2, to: Vec2): Direction | null {
  for (const dir of DIRECTIONS) {
    const v = VECTORS[dir];
    if (from.x + v.x === to.x && from.y + v.y === to.y) return dir;
  }
  return null;
}

export const inBounds = (size: GridSize, x: number, y: number): boolean =>
  Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < size.width && y < size.height;

export const cellIndex = (size: GridSize, x: number, y: number): number => y * size.width + x;

export const cellAt = (size: GridSize, index: number): Vec2 => ({
  x: index % size.width,
  y: Math.floor(index / size.width),
});

/** Case voisine dans une direction, ou null hors de la grille. */
export function neighbor(size: GridSize, x: number, y: number, dir: Direction): Vec2 | null {
  const v = VECTORS[dir];
  const nx = x + v.x;
  const ny = y + v.y;
  return inBounds(size, nx, ny) ? { x: nx, y: ny } : null;
}
