import type { CSSProperties, ReactNode } from "react";

import { SidebarProvider } from "~/components/ui/sidebar";

import { AppSidebar } from "./app-sidebar";

interface AppShellProps {
  children: ReactNode;
}

const SIDEBAR_STYLE = {
  "--sidebar-width": "14rem",
  "--sidebar-width-icon": "3rem",
} as CSSProperties;

export function AppShell({ children }: AppShellProps) {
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
        {children}
      </main>
    </SidebarProvider>
  );
}
