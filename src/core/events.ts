import type { SplitSide } from "./machines";
import type { MusicNoteToken } from "./types";

/** Événements typés émis par `step(tick)` — voir docs/02-mvp-specs.md §3.1. */
export type GameEvent =
  | { readonly type: "BEAT"; readonly tick: number; readonly beat: number; readonly isDownbeat: boolean }
  | { readonly type: "SPAWN"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  | {
      readonly type: "MOVE";
      readonly fromX: number;
      readonly fromY: number;
      readonly toX: number;
      readonly toY: number;
      readonly token: MusicNoteToken;
    }
  | { readonly type: "TRANSPOSE"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /** Le Diviseur (x, y) aiguille `token` vers `side` ; émis au moment où la particule sort. */
  | {
      readonly type: "SPLIT";
      readonly x: number;
      readonly y: number;
      readonly side: SplitSide;
      readonly token: MusicNoteToken;
    }
  | {
      readonly type: "COLLECT_SUCCESS";
      readonly x: number;
      readonly y: number;
      readonly token: MusicNoteToken;
      readonly progress: number;
      readonly target: number;
    }
  | { readonly type: "COLLECT_FAIL"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  | { readonly type: "BLOCKED"; readonly x: number; readonly y: number; readonly token: MusicNoteToken };

export type GameEventType = GameEvent["type"];

export type EventOfType<T extends GameEventType> = Extract<GameEvent, { type: T }>;
