import type { SaveData } from "../core";

/** Clé propre à la refonte « Mesures » : les parties du jeu d'avant gardent la leur, intacte. */
const KEY = "usine-harmonique:save:mesures";

/** Une sauvegarde refusée (illisible ou d'une autre version) y est mise de côté, sans jamais en écraser une plus ancienne. */
const ARCHIVE_KEY = "usine-harmonique:save:mesures:archive";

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

  /** Met de côté la sauvegarde actuelle, refusée, avant qu'une nouvelle partie ne la remplace. */
  archive(): void {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw !== null && window.localStorage.getItem(ARCHIVE_KEY) === null) window.localStorage.setItem(ARCHIVE_KEY, raw);
    } catch (error: unknown) {
      console.warn("Impossible de mettre la sauvegarde de côté", error);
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
