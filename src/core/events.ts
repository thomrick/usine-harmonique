import type { SplitSide } from "./machines";
import type { BarToken, ItemToken, MusicNoteToken, SheetToken, StaveToken } from "./types";

/** Événements typés émis par `step(tick)` — voir docs/02-mvp-specs.md §5.1. */
export type GameEvent =
  | { readonly type: "BEAT"; readonly tick: number; readonly beat: number; readonly isDownbeat: boolean }
  | { readonly type: "SPAWN"; readonly x: number; readonly y: number; readonly token: ItemToken }
  | {
      readonly type: "MOVE";
      readonly fromX: number;
      readonly fromY: number;
      readonly toX: number;
      readonly toY: number;
      readonly token: ItemToken;
    }
  | { readonly type: "TRANSPOSE"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /** Le Diviseur (x, y) aiguille `token` vers `side` ; émis au moment où la particule sort. */
  | {
      readonly type: "SPLIT";
      readonly x: number;
      readonly y: number;
      readonly side: SplitSide;
      readonly token: ItemToken;
    }
  /** Le Récepteur absorbe par son entrée (x, y) `token` : une Note, jouée aussitôt, ou une Mesure ou une Portée, jouée dès que possible. */
  | { readonly type: "COLLECT"; readonly x: number; readonly y: number; readonly token: ItemToken }
  /** Le Récepteur joue `token` : une Note reçue, ou celle de la case en cours de sa Mesure (de chaque Mesure de sa Portée) ; (x, y) : son entrée. */
  | { readonly type: "PLAY"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /** Le Récepteur commence la lecture de la Mesure ou de la Portée `token`, reçue par son entrée (x, y). */
  | { readonly type: "BAR_START"; readonly x: number; readonly y: number; readonly token: SheetToken }
  /** Le Récepteur a fini sa Mesure ou sa Portée (la suivante, s'il y en a une, commence au même tick). */
  | { readonly type: "BAR_END" }
  /** La Note `token` occupe l'emplacement en (x, y), case d'un Imprimeur. */
  | { readonly type: "STOCK"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /** L'Imprimeur (x, y) imprime ses Notes disponibles ; `token` = la Mesure imprimée (même id qu'à son entrée). */
  | { readonly type: "PRINT"; readonly x: number; readonly y: number; readonly token: BarToken }
  /**
   * La demande du niveau avance : `progress` livraisons comptées sur `target`, détaillées par part dans
   * `counts` (même ordre que `quotas`).
   */
  | {
      readonly type: "GOAL_PROGRESS";
      readonly levelId: string;
      readonly progress: number;
      readonly target: number;
      readonly counts: readonly number[];
    }
  /**
   * `token`, reçu en (x, y), n'est pas ce que demande la série (Mesures ou Portées) : les `lost` livraisons
   * déjà comptées sont perdues (suivi de GOAL_PROGRESS à 0 s'il y en avait).
   */
  | { readonly type: "SERIES_BREAK"; readonly x: number; readonly y: number; readonly token: ItemToken; readonly lost: number }
  /** L'Assembleur (x, y) réunit deux Mesures ou Portées (`inputs`) en une seule Portée (`token`). */
  | {
      readonly type: "ASSEMBLE";
      readonly x: number;
      readonly y: number;
      readonly token: StaveToken;
      readonly inputs: readonly [SheetToken, SheetToken];
    }
  /** Deux particules fusionnent en un Accord (`token`) dans le Fusionneur (x, y). */
  | {
      readonly type: "FUSE";
      readonly x: number;
      readonly y: number;
      readonly token: MusicNoteToken;
      readonly inputs: readonly [MusicNoteToken, MusicNoteToken];
    }
  /** Particule détruite après avoir attendu sa partenaire trop longtemps. */
  | { readonly type: "FUSE_FAIL"; readonly x: number; readonly y: number; readonly token: MusicNoteToken }
  /** Aide au réglage : la branche qui entre par `side` arrive `ticks` ticks trop tôt (à rallonger). */
  | {
      readonly type: "FUSE_OFFSET";
      readonly x: number;
      readonly y: number;
      readonly side: SplitSide;
      readonly ticks: number;
    }
  /** Le Boucleur (x, y) laisse partir une copie par sa droite ; `token` = la copie (echo ≥ 1). */
  | { readonly type: "ECHO"; readonly x: number; readonly y: number; readonly token: ItemToken }
  | { readonly type: "BLOCKED"; readonly x: number; readonly y: number; readonly token: ItemToken }
  /**
   * Demande du niveau `levelId` remplie, une seule fois : le niveau suivant (`nextLevelId`)
   * commence aussitôt dans le même monde ; absent, l'usine passe en écoute libre.
   */
  | { readonly type: "LEVEL_COMPLETE"; readonly levelId: string; readonly nextLevelId?: string };

export type GameEventType = GameEvent["type"];

export type EventOfType<T extends GameEventType> = Extract<GameEvent, { type: T }>;
