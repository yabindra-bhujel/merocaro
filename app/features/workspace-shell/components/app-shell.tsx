import { AlertTriangle, Command, X } from "lucide-react";
import { useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";

import { Button } from "~/components/ui/button";

import { SidebarProvider } from "~/components/ui/sidebar";
import { getDatabaseStorageMode, subscribeToDatabaseStorageMode } from "~/lib/db/sqlite-client";

import { AppSidebar } from "./app-sidebar";

interface AppShellProps {
  children: ReactNode;
  onOpenCommandPalette?: () => void;
}

const SIDEBAR_STYLE = {
  "--sidebar-width": "14rem",
  "--sidebar-width-icon": "3rem",
} as CSSProperties;

function getServerStorageMode() {
  return "unknown" as const;
}

export function AppShell({ children, onOpenCommandPalette }: AppShellProps) {
  const storageMode = useSyncExternalStore(
    subscribeToDatabaseStorageMode,
    getDatabaseStorageMode,
    getServerStorageMode,
  );
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const showTempStorageWarning = storageMode === "memory" && !bannerDismissed;

  return (
    <SidebarProvider style={SIDEBAR_STYLE} className="h-dvh overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:border focus:border-border focus:bg-background focus:px-3 focus:py-1.5 focus:text-sm focus:text-foreground"
      >
        Skip to main content
      </a>

      <AppSidebar />

      <main
        id="main-content"
        tabIndex={-1}
        className="scroll-region flex min-w-0 flex-1 flex-col overflow-hidden bg-background"
      >
        {onOpenCommandPalette ? (
          <div className="flex shrink-0 items-center justify-end border-b border-border bg-muted/15 px-3 py-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 text-xs text-muted-foreground"
              onClick={onOpenCommandPalette}
            >
              <Command className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Command palette</span>
              <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                ⌘K
              </kbd>
            </Button>
          </div>
        ) : null}

        {showTempStorageWarning ? (
          <div
            role="alert"
            className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-foreground"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AlertTriangle
                aria-hidden="true"
                className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
              />
              <span className="truncate">
                Temporary storage mode — browser OPFS is unavailable, so local changes will reset on
                reload.{" "}
                <Link to="/settings" className="font-medium underline underline-offset-2">
                  Export backup
                </Link>
              </span>
            </div>
            <button
              type="button"
              aria-label="Dismiss storage warning"
              onClick={() => setBannerDismissed(true)}
              className="rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </div>
        ) : null}

        {children}
      </main>
    </SidebarProvider>
  );
}
