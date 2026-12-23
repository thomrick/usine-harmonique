import type { MachineKind } from "./machines";

/** Causes d'échec d'une action. `core` ne connaît aucune langue : le texte affiché vient de `src/i18n/`. */
export type FailReason =
  | "hub-reserved"
  | "collector-fixed"
  | "collector-slot-locked"
  | "source-needs-deposit"
  | "out-of-grid"
  | "machine-unavailable"
  | "cell-occupied"
  | "no-machine"
  | "cadence-source-only"
  | "offset-source-only"
  | "no-gate"
  | "gate-hover"
  | "step-out-of-range"
  | "save-unreadable"
  | "save-old-map"
  | "save-version"
  | "save-invalid";

/** Précisions d'un échec, insérées dans son texte. */
export interface FailParams {
  readonly x?: number;
  readonly y?: number;
  readonly step?: number;
  readonly kind?: MachineKind;
  /** Détail technique (sauvegarde refusée). */
  readonly detail?: string;
}

export interface Failure {
  readonly ok: false;
  readonly reason: FailReason;
  readonly params?: FailParams;
}

/** Résultat typé pour les actions joueur : pas d'exception silencieuse. */
export type Result<T = void> = { readonly ok: true; readonly value: T } | Failure;

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });
export const fail = (reason: FailReason, params?: FailParams): Failure => ({ ok: false, reason, ...(params ? { params } : {}) });
