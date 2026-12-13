/** Gamme : les degrés sont des index dans `intervals` (demi-tons depuis la tonique). */
export interface ScaleDefinition {
  readonly id: string;
  readonly name: string;
  /** Note MIDI de la tonique à l'octave « normale » (octaveOffset 0). */
  readonly rootMidi: number;
  readonly intervals: readonly number[];
  readonly noteNames: readonly string[];
}

export const C_MAJOR_PENTATONIC: ScaleDefinition = {
  id: "c-major-pentatonic",
  name: "Do Majeur Pentatonique",
  rootMidi: 60,
  intervals: [0, 2, 4, 7, 9],
  noteNames: ["Do", "Ré", "Mi", "Sol", "La"],
};
