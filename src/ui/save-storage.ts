import type { SaveData } from "../core";

const KEY = "usine-harmonique:save";

/**
 * Accès au localStorage pour la sauvegarde. Le stockage peut être indisponible
 * (navigation privée, quota plein) : les erreurs sont signalées, jamais levées.
 */
export const saveStorage = {
  /** Sauvegarde brute (JSON parsé, à vérifier par `core`), ou null s'il n'y en a pas. */
  read(): unknown {
    try {
      const raw = window.localStorage.getItem(KEY);
      return raw === null ? null : (JSON.parse(raw) as unknown);
    } catch (error: unknown) {
      console.warn("Sauvegarde illisible, nouvelle partie", error);
      return null;
    }
  },

  write(data: SaveData): void {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
    } catch (error: unknown) {
      console.warn("Impossible de sauvegarder la partie", error);
    }
  },

  clear(): void {
    try {
      window.localStorage.removeItem(KEY);
    } catch (error: unknown) {
      console.warn("Impossible d'effacer la sauvegarde", error);
    }
  },
};
