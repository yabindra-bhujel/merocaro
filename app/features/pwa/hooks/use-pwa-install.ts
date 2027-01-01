import { useCallback, useSyncExternalStore } from "react";

import {
  dismissInstallBanner,
  dismissIosGuide,
  getInstallPromptSnapshot,
  getServerInstallPromptSnapshot,
  initInstallPromptListener,
  isInstallBannerDismissed,
  isIosDevice,
  isIosGuideDismissed,
  isStandalonePwa,
  promptPwaInstall,
  subscribeInstallPrompt,
} from "~/lib/pwa/install-prompt";

let installListenerInitialized = false;

function ensureInstallListener(): void {
  if (installListenerInitialized || typeof window === "undefined") {
    return;
  }
  installListenerInitialized = true;
  initInstallPromptListener();
}

export function usePwaInstall() {
  ensureInstallListener();

  const canNativeInstall = useSyncExternalStore(
    subscribeInstallPrompt,
    getInstallPromptSnapshot,
    getServerInstallPromptSnapshot,
  );

  const promptInstall = useCallback(async () => {
    const outcome = await promptPwaInstall();
    if (outcome === "dismissed") {
      dismissInstallBanner();
    }
    return outcome;
  }, []);

  const standalone = typeof window !== "undefined" && isStandalonePwa();
  const iosDevice = typeof window !== "undefined" && isIosDevice();

  return {
    canNativeInstall,
    standalone,
    iosDevice,
    installBannerDismissed: isInstallBannerDismissed(),
    iosGuideDismissed: isIosGuideDismissed(),
    promptInstall,
    dismissInstallBanner,
    dismissIosGuide,
  };
}
