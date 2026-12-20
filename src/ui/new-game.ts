/**
 * Bouton « Nouvelle partie » : efface la sauvegarde et repart d'un monde vide.
 * Deux clics pour confirmer (sans boîte de dialogue du navigateur) : le premier arme
 * le bouton pendant 3 secondes, le second confirme.
 */
export function mountNewGameButton(host: HTMLElement, onConfirm: () => void): void {
  const button = document.createElement("button");
  const idle = "Nouvelle partie";
  button.textContent = idle;
  button.title = "Efface la sauvegarde et repart d'un monde vide";
  let armed: number | undefined;
  button.addEventListener("click", () => {
    button.blur();
    if (armed === undefined) {
      button.textContent = "Tout effacer ?";
      button.classList.add("danger");
      armed = window.setTimeout(() => {
        armed = undefined;
        button.textContent = idle;
        button.classList.remove("danger");
      }, 3000);
      return;
    }
    window.clearTimeout(armed);
    onConfirm();
  });
  host.append(button);
}
