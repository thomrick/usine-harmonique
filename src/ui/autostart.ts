/**
 * L'usine tourne en permanence, sans bouton. Le navigateur n'autorise l'audio (donc
 * l'horloge maître) qu'après un geste de l'utilisateur : `start` est appelé au tout premier
 * clic ou à la première touche, n'importe où sur la page, puis plus jamais.
 */
export function startOnFirstGesture(start: () => Promise<void>): void {
  const events = ["pointerdown", "keydown"] as const;
  const once = (): void => {
    for (const type of events) window.removeEventListener(type, once, true);
    start().catch((error: unknown) => console.error("Impossible de démarrer l'audio", error));
  };
  for (const type of events) window.addEventListener(type, once, true);
}

/** Affiche le tempo de l'usine dans le HUD. */
export function mountTempo(host: HTMLElement, bpm: number): void {
  const label = document.createElement("span");
  label.className = "bpm";
  label.textContent = `${bpm} BPM`;
  host.append(label);
}
