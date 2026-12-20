/**
 * Application installable (PWA) : service worker (hors ligne) et vue paysage.
 * Le paysage est imposé par le manifeste une fois le jeu installé ; dans le navigateur d'un mobile,
 * « Jouer » passe en plein écran et verrouille le paysage quand l'appareil le permet. Sinon, un
 * écran (CSS, `.rotate`) invite à tourner l'appareil tant qu'il est en portrait.
 */

/** Enregistre le service worker (build publié seulement : en développement, il garderait d'anciens fichiers). */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error: unknown) => console.warn("Service worker indisponible", error));
  });
}

/** Appareil tactile (mobile, tablette) ? `?tactile` dans l'adresse force le mode tactile (essais sur ordinateur). */
export const isTouchDevice = (): boolean =>
  window.matchMedia("(pointer: coarse)").matches || new URLSearchParams(window.location.search).has("tactile");

/** Sur un appareil tactile : plein écran puis paysage verrouillé (à appeler pendant un geste). */
export async function enterLandscape(): Promise<void> {
  if (!isTouchDevice()) return;
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    }
    // `lock` manque sur certains navigateurs (Safari), malgré les types du DOM.
    if (typeof screen.orientation?.lock === "function") await screen.orientation.lock("landscape");
  } catch {
    // iOS et certains navigateurs refusent le verrouillage : l'invitation à tourner l'appareil prend le relais.
  }
}
