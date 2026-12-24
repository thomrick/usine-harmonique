import type { PlaceableKind } from "../machines";
import type { Shape } from "../types";

/** Note(s) attendue(s), en index absolus (docs/04 §Index absolu d'une note). Aucun champ : n'importe quelle note. */
export type NoteExpectation =
  | { readonly expectedNote?: never; readonly expectedChord?: never; readonly acceptedNotes?: never }
  | { readonly expectedNote: number; readonly expectedChord?: never; readonly acceptedNotes?: never }
  | { readonly expectedChord: readonly number[]; readonly expectedNote?: never; readonly acceptedNotes?: never }
  /** N'importe quelle note simple de l'ensemble, sans ordre imposé. */
  | { readonly acceptedNotes: readonly number[]; readonly expectedNote?: never; readonly expectedChord?: never };

/** `count` Notes de la forme `shape` (avec la note attendue, s'il y en a une), livrées directement. */
export type NoteQuota = { readonly kind: "note"; readonly shape: Shape; readonly count: number } & NoteExpectation;

/** `count` Mesures imprimées exactement comme `slots` (une forme par case, null : silence). */
export interface BarQuota {
  readonly kind: "bar";
  readonly slots: readonly (Shape | null)[];
  readonly count: number;
}

/** `count` Portées faites exactement de ces Mesures, dans n'importe quel ordre. */
export interface StaveQuota {
  readonly kind: "stave";
  readonly bars: readonly BarQuota["slots"][];
  readonly count: number;
}

/** Une part de la demande d'un niveau, comptée à la livraison dans un Récepteur. */
export type Quota = NoteQuota | BarQuota | StaveQuota;

/** Un niveau est une demande du bloc central ; le monde est conservé d'un niveau à l'autre. */
export interface LevelDefinition {
  readonly id: string;
  /** Livraisons à compter ; le niveau est terminé quand toutes les parts sont remplies. */
  readonly quotas: readonly Quota[];
  /** Machines posables pendant ce niveau. */
  readonly tools: readonly PlaceableKind[];
}

/** Livraisons à atteindre (somme des parts). */
export const levelTarget = (level: LevelDefinition): number => level.quotas.reduce((sum, quota) => sum + quota.count, 0);

const HAT = "triangle";
const SNARE = "diamond";
const KICK = "hexagon";

/** Charleston du thème : une croche dans chaque case. */
const HAT_EIGHTHS = [HAT, HAT, HAT, HAT, HAT, HAT, HAT, HAT] as const;

/** Caisse claire du thème : temps 2 et 4. */
const SNARE_BACKBEAT = [null, null, SNARE, null, null, null, SNARE, null] as const;

/** Progression du jeu. Noms et consignes : `src/i18n/`. */
export const LEVELS: readonly LevelDefinition[] = [
  {
    id: "notes-charleston",
    quotas: [{ kind: "note", shape: HAT, count: 16 }],
    tools: ["source", "belt"],
  },
  {
    id: "mesures-charleston",
    // Sur chaque temps : cases 1, 3, 5 et 7.
    quotas: [{ kind: "bar", slots: [HAT, null, HAT, null, HAT, null, HAT, null], count: 8 }],
    tools: ["source", "belt", "printer"],
  },
  {
    id: "croches-charleston",
    quotas: [{ kind: "bar", slots: HAT_EIGHTHS, count: 8 }],
    tools: ["source", "belt", "printer"],
  },
  {
    id: "portee-charleston-caisse",
    // Le charleston du niveau 3, et la caisse claire du thème.
    quotas: [{ kind: "stave", bars: [HAT_EIGHTHS, SNARE_BACKBEAT], count: 8 }],
    tools: ["source", "belt", "printer", "assembler"],
  },
  {
    id: "portee-batterie",
    // La batterie complète du thème : la Portée du niveau 4, et la grosse caisse aux cases 1, 5 et 6.
    quotas: [{ kind: "stave", bars: [HAT_EIGHTHS, SNARE_BACKBEAT, [KICK, null, null, null, KICK, KICK, null, null]], count: 8 }],
    tools: ["source", "belt", "printer", "assembler"],
  },
];

export const findLevel = (id: string): LevelDefinition | undefined => LEVELS.find((level) => level.id === id);
