const INSTALL_BANNER_DISMISSED_KEY = "slate.pwa.install-banner-dismissed";
const IOS_GUIDE_DISMISSED_KEY = "slate.pwa.ios-guide-dismissed";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let listener: (() => void) | null = null;

export function initInstallPromptListener(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    listener?.();
  });
}

export function subscribeInstallPrompt(onStoreChange: () => void): () => void {
  listener = onStoreChange;
  return () => {
    if (listener === onStoreChange) {
      listener = null;
    }
  };
}

export function getInstallPromptSnapshot(): boolean {
  return deferredPrompt !== null;
}

export function getServerInstallPromptSnapshot(): boolean {
  return false;
}

export async function promptPwaInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  if (!deferredPrompt) {
    return "unavailable";
  }

  const prompt = deferredPrompt;
  await prompt.prompt();
  const choice = await prompt.userChoice;
  deferredPrompt = null;
  listener?.();
  return choice.outcome;
}

export function isStandalonePwa(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean };
  if (navigatorWithStandalone.standalone) {
    return true;
  }

  return window.matchMedia("(display-mode: standalone)").matches;
}

export function isIosDevice(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }

  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function readDismissed(key: string): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeDismissed(key: string): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(key, "1");
  } catch {
    // Ignore storage errors.
  }
}

export function isInstallBannerDismissed(): boolean {
  return readDismissed(INSTALL_BANNER_DISMISSED_KEY);
}

export function dismissInstallBanner(): void {
  writeDismissed(INSTALL_BANNER_DISMISSED_KEY);
}

export function isIosGuideDismissed(): boolean {
  return readDismissed(IOS_GUIDE_DISMISSED_KEY);
}

export function dismissIosGuide(): void {
  writeDismissed(IOS_GUIDE_DISMISSED_KEY);
}
