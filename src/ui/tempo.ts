import { localized, t } from "../i18n";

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
    button.textContent = on ? t().hud.guideOn : t().hud.guideOff;
    button.title = t().hud.guideTitle;
    button.classList.toggle("active", on);
  };
  button.addEventListener("click", () => {
    button.blur();
    on = !on;
    onChange(on);
    refresh();
  });
  localized(refresh);
  host.append(button);
}
