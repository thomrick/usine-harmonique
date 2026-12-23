import { localized, t } from "../i18n";

/**
 * Bouton « Nouvelle partie » : efface la sauvegarde et repart d'un monde vide.
 * Deux clics pour confirmer (sans boîte de dialogue du navigateur) : le premier arme
 * le bouton pendant 3 secondes, le second confirme.
 */
export function mountNewGameButton(host: HTMLElement, onConfirm: () => void): void {
  const button = document.createElement("button");
  let armed: number | undefined;
  const refresh = (): void => {
    button.textContent = armed === undefined ? t().hud.newGame : t().hud.newGameConfirm;
    button.title = t().hud.newGameTitle;
    button.classList.toggle("danger", armed !== undefined);
  };
  button.addEventListener("click", () => {
    button.blur();
    if (armed === undefined) {
      armed = window.setTimeout(() => {
        armed = undefined;
        refresh();
      }, 3000);
      refresh();
      return;
    }
    window.clearTimeout(armed);
    onConfirm();
  });
  localized(refresh);
  host.append(button);
}
