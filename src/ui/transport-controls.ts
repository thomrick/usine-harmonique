export interface TransportControlsHandlers {
  readonly onPlay: () => Promise<void>;
  readonly onStop: () => void;
}

/** Bouton Lecture/Stop : l'audio navigateur exige un geste utilisateur. */
export function mountTransportControls(
  host: HTMLElement,
  bpm: number,
  handlers: TransportControlsHandlers,
): void {
  const button = document.createElement("button");
  const label = document.createElement("span");
  label.className = "bpm";
  label.textContent = `${bpm} BPM`;
  let playing = false;

  const refresh = (): void => {
    button.textContent = playing ? "■ Stop" : "▶ Lecture";
  };

  button.addEventListener("click", () => {
    if (playing) {
      handlers.onStop();
      playing = false;
      refresh();
      return;
    }
    handlers.onPlay().then(
      () => {
        playing = true;
        refresh();
      },
      (error: unknown) => console.error("Impossible de démarrer l'audio", error),
    );
  });

  refresh();
  host.append(button, label);
}
