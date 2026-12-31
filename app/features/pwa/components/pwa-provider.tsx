import { Download, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Button } from "~/components/ui/button";
import {
  registerServiceWorker,
  type ServiceWorkerController,
} from "~/lib/pwa/register-service-worker";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaProvider() {
  const [updateController, setUpdateController] = useState<ServiceWorkerController | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installDismissed, setInstallDismissed] = useState(false);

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

  useEffect(() => {
    function handleBeforeInstall(event: Event) {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    updateController?.applyUpdate();
  }, [updateController]);

  async function handleInstall() {
    if (!installPrompt) {
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallPrompt(null);
    if (choice.outcome === "dismissed") {
      setInstallDismissed(true);
    }
  }

  const showInstall = installPrompt && !installDismissed;

  if (!updateController && !showInstall) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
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

      {showInstall ? (
        <div
          role="status"
          className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-xl border border-border bg-popover px-3 py-2.5 text-xs shadow-lg ring-1 ring-foreground/10"
        >
          <span className="text-foreground">
            Install merocaro for offline access from your home screen.
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7"
              onClick={() => setInstallDismissed(true)}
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
    </div>
  );
}
