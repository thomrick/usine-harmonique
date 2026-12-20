import * as Tone from "tone";
import type { GameEvent, ScaleDefinition, Shape } from "../core";
import { createBass, createGuitar, createHiHat, type Instrument } from "./instruments";
import { MixBus } from "./mix-bus";
import { tokenToNotes } from "./notes";

/**
 * Sonorise les événements de la simulation au temps audio exact, sans jamais
 * modifier l'état du jeu (docs/03-audio-engine.md).
 *
 * Seul le Collecteur joue : à chaque particule livrée (`COLLECT`), il joue sa note,
 * ou toutes les notes de l'Accord, avec l'instrument de sa forme, sans effet.
 * Les autres machines et les blocages sont silencieux.
 */
export class AudioEngine {
  private readonly bus = new MixBus();
  private readonly instruments: Record<Shape, Instrument>;

  constructor(private readonly scale: ScaleDefinition) {
    this.instruments = {
      circle: createGuitar(this.bus.input),
      square: createBass(this.bus.input),
      triangle: createHiHat(this.bus.input),
    };
  }

  /** Joue les événements d'un tick. Une même note d'un même instrument n'est jouée qu'une fois par tick. */
  play(events: readonly GameEvent[], time: number): void {
    const notes: Record<Shape, Set<Tone.Unit.Note>> = { circle: new Set(), square: new Set(), triangle: new Set() };
    for (const event of events) {
      if (event.type !== "COLLECT") continue;
      for (const note of tokenToNotes(event.token, this.scale)) notes[event.token.shape].add(note);
    }
    for (const shape of ["circle", "square", "triangle"] as const) {
      if (notes[shape].size > 0) this.instruments[shape].play([...notes[shape]], time);
    }
  }

  /** Coupe immédiatement toutes les queues sonores. */
  releaseAll(): void {
    for (const instrument of Object.values(this.instruments)) instrument.release();
  }

  dispose(): void {
    for (const instrument of Object.values(this.instruments)) instrument.dispose();
    this.bus.dispose();
  }
}
