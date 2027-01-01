import { Download, Smartphone } from "lucide-react";
import { useState } from "react";

import { Button } from "~/components/ui/button";
import { usePwaInstall } from "~/features/pwa/hooks/use-pwa-install";
import { useIsMobile } from "~/hooks/use-mobile";

export function InstallAppSection() {
  const isMobile = useIsMobile();
  const { canNativeInstall, standalone, iosDevice, promptInstall, dismissInstallBanner } =
    usePwaInstall();
  const [installing, setInstalling] = useState(false);
  const [installMessage, setInstallMessage] = useState<string | null>(null);

  if (standalone) {
    return (
      <section aria-label="Install app" className="space-y-3">
        <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
          Install app
        </h2>
        <div className="rounded-lg border border-border bg-card px-4 py-3.5 text-sm text-muted-foreground">
          merocaro is installed on this device. Open it from your home screen or app list.
        </div>
      </section>
    );
  }

  async function handleInstall() {
    setInstalling(true);
    setInstallMessage(null);
    try {
      const outcome = await promptInstall();
      if (outcome === "accepted") {
        setInstallMessage(
          "Install started. Open merocaro from the new home screen icon (not the Chrome tab).",
        );
      } else if (outcome === "dismissed") {
        setInstallMessage("Install cancelled. You can try again from the browser menu.");
      } else {
        setInstallMessage(
          "Install is not available yet. Use the browser menu (⋮) and choose Install app or Add to Home screen.",
        );
      }
    } finally {
      setInstalling(false);
    }
  }

  const showIosSteps = iosDevice && !canNativeInstall;

  return (
    <section aria-label="Install app" className="space-y-3">
      <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
        Install app
      </h2>
      <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <Smartphone
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <div className="text-sm font-medium text-foreground">Add merocaro to your phone</div>
              <p className="text-xs text-muted-foreground">
                Local data stays on this device. After install, open the{" "}
                <span className="font-medium text-foreground">home screen icon</span> — not a
                browser bookmark — so the address bar stays hidden like an app.
                {isMobile ? "" : " (try on your phone)."}
              </p>
            </div>
          </div>

          {canNativeInstall ? (
            <Button
              type="button"
              size="sm"
              className="h-8 shrink-0 gap-1 self-start"
              disabled={installing}
              onClick={() => void handleInstall()}
            >
              <Download className="size-3.5" aria-hidden="true" />
              {installing ? "Installing…" : "Install"}
            </Button>
          ) : null}
        </div>

        {showIosSteps ? (
          <ol className="list-decimal space-y-2 px-4 py-3.5 pl-10 text-xs text-muted-foreground">
            <li>
              Tap <span className="font-medium text-foreground">Share</span> in Safari (square with
              arrow).
            </li>
            <li>
              Choose <span className="font-medium text-foreground">Add to Home Screen</span>.
            </li>
            <li>
              Tap <span className="font-medium text-foreground">Add</span> — merocaro opens like an
              app.
            </li>
          </ol>
        ) : null}

        {!canNativeInstall && !showIosSteps ? (
          <p className="px-4 py-3.5 text-xs text-muted-foreground">
            On Android Chrome, open the browser menu and choose{" "}
            <span className="font-medium text-foreground">Install app</span> or{" "}
            <span className="font-medium text-foreground">Add to Home screen</span>. If you
            dismissed the install banner, refresh the page or return here after browsing a bit.
          </p>
        ) : null}

        {installMessage ? (
          <p
            className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground"
            role="status"
          >
            {installMessage}
          </p>
        ) : null}

        {canNativeInstall ? (
          <div className="border-t border-border px-4 py-2">
            <button
              type="button"
              className="text-xs font-medium text-muted-foreground hover:text-foreground"
              onClick={() => {
                dismissInstallBanner();
                setInstallMessage(
                  "Install banner hidden. Use the Install button above when ready.",
                );
              }}
            >
              Hide bottom install banner
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
