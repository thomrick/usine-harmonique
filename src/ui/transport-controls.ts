export interface TransportControlsHandlers {
  /** `fromStop` : vrai si la partie repart de zéro, faux pour une reprise après pause. */
  readonly onPlay: (fromStop: boolean) => Promise<void>;
  readonly onPause: () => void;
  readonly onStop: () => void;
}

type TransportState = "stopped" | "playing" | "paused";

/**
 * Lecture / Pause (et touche Espace) + Stop.
 * L'audio navigateur exige un geste utilisateur pour démarrer.
 */
export function mountTransportControls(host: HTMLElement, bpm: number, handlers: TransportControlsHandlers): void {
  const playButton = document.createElement("button");
  playButton.className = "play";
  const stopButton = document.createElement("button");
  stopButton.textContent = "■ Stop";
  const label = document.createElement("span");
  label.className = "bpm";
  label.textContent = `${bpm} BPM`;
  let state: TransportState = "stopped";
  let starting = false;

  const refresh = (): void => {
    playButton.textContent = state === "playing" ? "❚❚ Pause" : "▶ Lecture";
    stopButton.disabled = state === "stopped";
  };

  const togglePlay = (): void => {
    if (starting) return;
    if (state === "playing") {
      handlers.onPause();
      state = "paused";
      refresh();
      return;
    }
    starting = true;
    handlers.onPlay(state === "stopped").then(
      () => {
        state = "playing";
        starting = false;
        refresh();
      },
      (error: unknown) => {
        starting = false;
        console.error("Impossible de démarrer l'audio", error);
      },
    );
  };

  const stop = (): void => {
    if (state === "stopped") return;
    handlers.onStop();
    state = "stopped";
    refresh();
  };

  playButton.addEventListener("click", () => {
    playButton.blur();
    togglePlay();
  });
  stopButton.addEventListener("click", () => {
    stopButton.blur();
    stop();
  });
  window.addEventListener("keydown", (e) => {
    if (e.code !== "Space") return;
    e.preventDefault();
    togglePlay();
  });
  refresh();
  host.append(playButton, stopButton, label);
}
