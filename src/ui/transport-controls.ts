export interface TransportControlsHandlers {
  readonly onPlay: () => Promise<void>;
  readonly onStop: () => void;
}

export interface TransportControls {
  toggle(): void;
}

/** Bouton Lecture/Stop (et touche Espace) : l'audio navigateur exige un geste utilisateur. */
export function mountTransportControls(
  host: HTMLElement,
  bpm: number,
  handlers: TransportControlsHandlers,
): TransportControls {
  const button = document.createElement("button");
  button.className = "play";
  const label = document.createElement("span");
  label.className = "bpm";
  label.textContent = `${bpm} BPM`;
  let playing = false;
  let starting = false;

  const refresh = (): void => {
    button.textContent = playing ? "■ Stop" : "▶ Lecture";
  };

  const toggle = (): void => {
    if (starting) return;
    if (playing) {
      handlers.onStop();
      playing = false;
      refresh();
      return;
    }
    starting = true;
    handlers.onPlay().then(
      () => {
        playing = true;
        starting = false;
        refresh();
      },
      (error: unknown) => {
        starting = false;
        console.error("Impossible de démarrer l'audio", error);
      },
    );
  };

  button.addEventListener("click", () => {
    button.blur();
    toggle();
  });
  window.addEventListener("keydown", (e) => {
    if (e.code !== "Space") return;
    e.preventDefault();
    toggle();
  });
  refresh();
  host.append(button, label);
  return { toggle };
}
