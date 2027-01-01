import { AlertTriangle, Search, X } from "lucide-react";
import { useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";

import { Button } from "~/components/ui/button";
import { SidebarProvider, SidebarTrigger, useSidebar } from "~/components/ui/sidebar";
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

function MobileTopBar({ onOpenCommandPalette }: { onOpenCommandPalette?: () => void }) {
  const { isMobile } = useSidebar();

  if (!isMobile) {
    return null;
  }

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-3 md:hidden print:hidden">
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger aria-label="Open menu" />
        <Link to="/" className="flex min-w-0 items-center gap-2">
          <img
            src="/icon-192.png"
            alt=""
            width={20}
            height={20}
            className="size-5 shrink-0 rounded-md"
          />
          <span className="truncate text-sm font-semibold tracking-tight text-foreground">
            merocaro
          </span>
        </Link>
      </div>

      {onOpenCommandPalette ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Open command palette"
          onClick={onOpenCommandPalette}
          className="text-muted-foreground hover:text-foreground"
        >
          <Search className="size-4" aria-hidden="true" />
        </Button>
      ) : null}
    </header>
  );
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
    <SidebarProvider
      style={SIDEBAR_STYLE}
      className="h-dvh overflow-hidden print:h-auto print:overflow-visible"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:border focus:border-border focus:bg-background focus:px-3 focus:py-1.5 focus:text-sm focus:text-foreground print:hidden"
      >
        Skip to main content
      </a>

      <AppSidebar onOpenCommandPalette={onOpenCommandPalette} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-background print:overflow-visible">
        <MobileTopBar onOpenCommandPalette={onOpenCommandPalette} />

        <main
          id="main-content"
          tabIndex={-1}
          className="app-main scroll-region flex min-w-0 flex-1 flex-col overflow-hidden bg-background print:overflow-visible"
        >
          {showTempStorageWarning ? (
            <div
              role="alert"
              className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-foreground print:hidden"
            >
              <div className="flex min-w-0 items-center gap-2">
                <AlertTriangle
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                />
                <span className="truncate">
                  Temporary storage mode — browser OPFS is unavailable, so local changes will reset
                  on reload.{" "}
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
      </div>
    </SidebarProvider>
  );
}
