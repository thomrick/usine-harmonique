/** Affiche le tempo de l'usine dans le HUD. */
export function mountTempo(host: HTMLElement, bpm: number): void {
  const label = document.createElement("span");
  label.className = "bpm";
  label.textContent = `${bpm} BPM`;
  host.append(label);
}
