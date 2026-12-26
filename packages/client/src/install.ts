import { writable } from "svelte/store";

/** Chromium-event waarmee je zelf een installatieknop kunt aanbieden. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
}

// "button" = de browser kan installeren via onze knop, "ios" = alleen via het
// deelmenu, "none" = al geïnstalleerd of niet (via ons) te installeren.
export type InstallMode = "none" | "button" | "ios";

const standalone =
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

// Een iPad doet zich voor als Mac, maar heeft wel een aanraakscherm.
const isIos =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);

export const installMode = writable<InstallMode>(
  !standalone && isIos ? "ios" : "none",
);

let deferred: BeforeInstallPromptEvent | null = null;

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault(); // geen eigen balk van de browser; wij tonen een knop
  deferred = e as BeforeInstallPromptEvent;
  installMode.set("button");
});

window.addEventListener("appinstalled", () => {
  deferred = null;
  installMode.set("none");
});

export async function install(): Promise<void> {
  if (!deferred) return;
  const event = deferred;
  // Het event werkt maar één keer; de browser stuurt zo nodig een nieuw.
  deferred = null;
  installMode.set("none");
  await event.prompt();
}
