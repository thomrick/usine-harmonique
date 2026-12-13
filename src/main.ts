import { MasterClock } from "./audio/master-clock";
import { Metronome } from "./audio/metronome";
import { Simulation } from "./core";
import { Stage } from "./render/stage";
import { mountTransportControls } from "./ui/transport-controls";

function requireElement(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Élément #${id} introuvable`);
  return el;
}

async function boot(): Promise<void> {
  const simulation = new Simulation();
  const stage = new Stage();
  await stage.init(requireElement("stage"));

  let metronome: Metronome | null = null;
  const clock = new MasterClock((tick, time) => {
    const events = simulation.step(tick);
    if (events.length === 0) return;
    metronome?.play(events, time);
    MasterClock.atAudibleTime(() => stage.handle(events), time);
  });

  mountTransportControls(requireElement("hud"), simulation.timing.bpm, {
    onPlay: async () => {
      metronome ??= new Metronome();
      simulation.reset();
      await clock.start(simulation.timing.bpm);
    },
    onStop: () => clock.stop(),
  });
}

boot().catch((error: unknown) => console.error(error));
