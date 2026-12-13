export interface LevelOption {
  readonly id: string;
  readonly label: string;
}

/** Liste déroulante des niveaux ; `onSelect` reçoit l'id du niveau choisi. */
export function mountLevelSelect(
  host: HTMLElement,
  options: readonly LevelOption[],
  currentId: string,
  onSelect: (id: string) => void,
): void {
  const select = document.createElement("select");
  select.className = "level-select";
  select.title = "Choisir un niveau";
  for (const option of options) {
    const el = document.createElement("option");
    el.value = option.id;
    el.textContent = option.label;
    el.selected = option.id === currentId;
    select.append(el);
  }
  select.addEventListener("change", () => {
    // Rend le focus au jeu : les raccourcis (1-4, R, Espace) ne doivent pas piloter la liste.
    select.blur();
    onSelect(select.value);
  });
  host.append(select);
}
