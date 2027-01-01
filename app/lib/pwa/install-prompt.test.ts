import { afterEach, describe, expect, it, vi } from "vitest";

import {
  dismissInstallBanner,
  getInstallPromptSnapshot,
  initInstallPromptListener,
  isInstallBannerDismissed,
  promptPwaInstall,
} from "./install-prompt";

describe("install-prompt", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it("captures beforeinstallprompt and runs prompt", async () => {
    initInstallPromptListener();

    const prompt = vi.fn().mockResolvedValue(undefined);
    const userChoice = Promise.resolve({ outcome: "accepted" as const });
    window.dispatchEvent(
      Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
        prompt,
        userChoice,
      }),
    );

    expect(getInstallPromptSnapshot()).toBe(true);
    await expect(promptPwaInstall()).resolves.toBe("accepted");
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(getInstallPromptSnapshot()).toBe(false);
  });

  it("persists install banner dismissal", () => {
    expect(isInstallBannerDismissed()).toBe(false);
    dismissInstallBanner();
    expect(isInstallBannerDismissed()).toBe(true);
  });
});
