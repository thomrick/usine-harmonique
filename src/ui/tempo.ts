/** Affiche le tempo de l'usine dans le HUD. */
export function mountTempo(host: HTMLElement, bpm: number): void {
  const label = document.createElement("span");
  label.className = "bpm";
  label.textContent = `${bpm} BPM`;
  host.append(label);
}

/** Bouton du guide : le bloc central joue doucement les notes de la partition qui manquent. */
export function mountGuideToggle(host: HTMLElement, onChange: (on: boolean) => void): void {
  const button = document.createElement("button");
  let on = false;
  const refresh = (): void => {
    button.textContent = on ? "♪ Guide : activé" : "♪ Guide : coupé";
    button.title = "Le bloc central chante doucement les notes de la partition que l'usine ne joue pas encore";
    button.classList.toggle("active", on);
  };
  button.addEventListener("click", () => {
    button.blur();
    on = !on;
    onChange(on);
    refresh();
  });
  refresh();
  host.append(button);
}
