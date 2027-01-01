import { Download, RefreshCw, Share } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Button } from "~/components/ui/button";
import { usePwaInstall } from "~/features/pwa/hooks/use-pwa-install";
import { useIsMobile } from "~/hooks/use-mobile";
import {
  dismissInstallBanner,
  dismissIosGuide,
  isInstallBannerDismissed,
  isIosGuideDismissed,
} from "~/lib/pwa/install-prompt";
import {
  registerServiceWorker,
  type ServiceWorkerController,
} from "~/lib/pwa/register-service-worker";

export function PwaProvider() {
  const isMobile = useIsMobile();
  const { canNativeInstall, iosDevice, standalone, promptInstall } = usePwaInstall();
  const [updateController, setUpdateController] = useState<ServiceWorkerController | null>(null);
  const [installDismissed, setInstallDismissed] = useState(() => isInstallBannerDismissed());
  const [iosGuideDismissed, setIosGuideDismissed] = useState(() => isIosGuideDismissed());

  useEffect(() => {
    registerServiceWorker((controller) => {
      setUpdateController(controller);
    });

    function handleControllerChange() {
      window.location.reload();
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
    }

    return () => {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      }
    };
  }, []);

  const applyUpdate = useCallback(() => {
    updateController?.applyUpdate();
  }, [updateController]);

  async function handleInstall() {
    const outcome = await promptInstall();
    if (outcome === "dismissed") {
      dismissInstallBanner();
      setInstallDismissed(true);
    }
    if (outcome === "accepted") {
      setInstallDismissed(true);
    }
  }

  const showNativeInstall = canNativeInstall && !installDismissed;
  const showIosGuide =
    isMobile && iosDevice && !standalone && !iosGuideDismissed && !canNativeInstall;

  if (!updateController && !showNativeInstall && !showIosGuide) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-3 pb-[env(safe-area-inset-bottom)]">
      {updateController ? (
        <div
          role="status"
          className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-xl border border-border bg-popover px-3 py-2.5 text-xs shadow-lg ring-1 ring-foreground/10"
        >
          <span className="text-foreground">A new version of merocaro is ready.</span>
          <Button type="button" size="sm" className="h-7 gap-1" onClick={applyUpdate}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Update
          </Button>
        </div>
      ) : null}

      {showNativeInstall ? (
        <div
          role="status"
          className="pointer-events-auto flex w-full max-w-md flex-col gap-2 rounded-xl border border-border bg-popover px-3 py-2.5 text-xs shadow-lg ring-1 ring-foreground/10 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="text-foreground">
            Install merocaro for offline use from your home screen.
          </span>
          <div className="flex shrink-0 items-center justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7"
              onClick={() => {
                dismissInstallBanner();
                setInstallDismissed(true);
              }}
            >
              Not now
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-7 gap-1"
              onClick={() => void handleInstall()}
            >
              <Download className="size-3.5" aria-hidden="true" />
              Install
            </Button>
          </div>
        </div>
      ) : null}

      {showIosGuide ? (
        <div
          role="status"
          className="pointer-events-auto flex w-full max-w-md flex-col gap-2 rounded-xl border border-border bg-popover px-3 py-2.5 text-xs shadow-lg ring-1 ring-foreground/10"
        >
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <Share className="size-3.5 shrink-0" aria-hidden="true" />
            Add merocaro to your home screen
          </span>
          <p className="text-muted-foreground">
            Safari → Share → <span className="font-medium text-foreground">Add to Home Screen</span>
            . Then launch from the icon — bookmarks still open inside Safari.
          </p>
          <div className="flex justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7"
              onClick={() => {
                dismissIosGuide();
                setIosGuideDismissed(true);
              }}
            >
              Got it
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
