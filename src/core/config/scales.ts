/** Gamme : les degrés sont des index dans `intervals` (demi-tons depuis la tonique). */
export interface ScaleDefinition {
  readonly id: string;
  readonly name: string;
  /** Tonique à l'octave « normale » (octaveOffset 0), en notation scientifique (ex : "C4"). */
  readonly root: string;
  readonly intervals: readonly number[];
  readonly noteNames: readonly string[];
}

export const C_MAJOR_PENTATONIC: ScaleDefinition = {
  id: "c-major-pentatonic",
  name: "Do Majeur Pentatonique",
  root: "C4",
  intervals: [0, 2, 4, 7, 9],
  noteNames: ["Do", "Ré", "Mi", "Sol", "La"],
};

export const A_MINOR_PENTATONIC: ScaleDefinition = {
  id: "a-minor-pentatonic",
  name: "La Mineur Pentatonique",
  root: "A3",
  intervals: [0, 3, 5, 7, 10],
  noteNames: ["La", "Do", "Ré", "Mi", "Sol"],
};

/** Ré Dorien pentatonique : sous-ensemble du mode Dorien, `+1` donne Ré → Mi → Fa → La. */
export const D_DORIAN_PENTATONIC: ScaleDefinition = {
  id: "d-dorian-pentatonic",
  name: "Ré Dorien Pentatonique",
  root: "D4",
  intervals: [0, 2, 3, 7, 9],
  noteNames: ["Ré", "Mi", "Fa", "La", "Si"],
};

/** Fa Majeur pentatonique, grave (Fa3) : Fa3 = 0, Sol4 = 6, La4 = 7, Do5 = 8 en index absolu. */
export const F_MAJOR_PENTATONIC: ScaleDefinition = {
  id: "f-major-pentatonic",
  name: "Fa Majeur Pentatonique",
  root: "F3",
  intervals: [0, 2, 4, 7, 9],
  noteNames: ["Fa", "Sol", "La", "Do", "Ré"],
};
