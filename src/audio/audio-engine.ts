import * as Tone from "tone";
import type { GameEvent, LevelDefinition } from "../core";
import { createCollectorVoice } from "./instruments";
import { MixBus } from "./mix-bus";
import { tokenToNotes } from "./notes";

/**
 * Sonorise les événements de la simulation au temps audio exact, sans jamais
 * modifier l'état du jeu (docs/03-audio-engine.md).
 *
 * Seul le Collecteur joue : à chaque particule reçue (`COLLECT_SUCCESS` ou `COLLECT_FAIL`),
 * il joue sa note, ou toutes les notes de l'Accord, telle quelle et sans effet.
 * Les autres machines, les blocages et les fusions ratées sont silencieux :
 * la musique est celle que l'usine du joueur livre aux collecteurs.
 */
export class AudioEngine {
  private readonly bus = new MixBus();
  private readonly voice: Tone.PolySynth;

  constructor(private readonly level: LevelDefinition) {
    this.voice = createCollectorVoice(this.bus.input);
  }

  /** Joue les événements d'un tick. Une même note n'est déclenchée qu'une fois par tick. */
  play(events: readonly GameEvent[], time: number): void {
    const notes = new Set<Tone.Unit.Note>();
    for (const event of events) {
      if (event.type !== "COLLECT_SUCCESS" && event.type !== "COLLECT_FAIL") continue;
      for (const note of tokenToNotes(event.token, this.level.scale)) notes.add(note);
    }
    if (notes.size > 0) this.voice.triggerAttackRelease([...notes], "8n", time, 0.8);
  }

  /** Coupe immédiatement toutes les queues sonores. */
  releaseAll(): void {
    this.voice.releaseAll();
  }

  dispose(): void {
    this.voice.dispose();
    this.bus.dispose();
  }
}
