import { defineConfig } from "vitest/config";

export default defineConfig({
  // Chemins relatifs : le jeu fonctionne à la racine (dev) comme sous /usine-harmonique/ (GitHub Pages).
  base: "./",
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
});
