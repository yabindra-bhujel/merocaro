import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router";

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenuButton,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "~/components/ui/sidebar";
import { readHiddenNavIds, subscribeToPreferences } from "~/lib/preferences";

import {
  filterVisibleNavItems,
  HOME_NAV_ITEM,
  SYSTEM_NAV_ITEMS,
  WORKSPACE_NAV_ITEMS,
} from "../config/navigation";
import { SidebarNavGroup } from "./sidebar-nav-group";

interface AppSidebarProps {
  onOpenCommandPalette?: () => void;
}

export function AppSidebar({ onOpenCommandPalette }: AppSidebarProps) {
  const { pathname } = useLocation();
  const { isMobile, setOpenMobile } = useSidebar();
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => readHiddenNavIds());

  useEffect(() => {
    return subscribeToPreferences(() => {
      setHiddenIds(readHiddenNavIds());
    });
  }, []);

  const visibleWorkspaceItems = useMemo(
    () => [HOME_NAV_ITEM, ...filterVisibleNavItems(WORKSPACE_NAV_ITEMS, new Set(hiddenIds))],
    [hiddenIds],
  );

  function closeMobileDrawer() {
    if (isMobile) {
      setOpenMobile(false);
    }
  }

  return (
    <Sidebar collapsible="icon" variant="sidebar">
      <SidebarHeader className="h-12 flex-row items-center justify-between border-b border-sidebar-border px-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <Link
          to="/"
          onClick={closeMobileDrawer}
          className="flex items-center gap-2 overflow-hidden group-data-[collapsible=icon]:hidden"
        >
          <img
            src="/icon-192.png"
            alt=""
            width={22}
            height={22}
            className="size-[22px] shrink-0 rounded-md"
          />
          <span className="truncate text-sm font-semibold tracking-tight text-sidebar-foreground">
            merocaro
          </span>
        </Link>

        <SidebarTrigger aria-label="Toggle sidebar" />
      </SidebarHeader>

      <SidebarContent className="scroll-region py-2">
        {onOpenCommandPalette ? (
          <div className="px-2 pb-1 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
            <SidebarMenuButton
              type="button"
              tooltip="Search (⌘K)"
              aria-label="Open command palette"
              onClick={() => {
                closeMobileDrawer();
                onOpenCommandPalette();
              }}
              className="justify-between border border-sidebar-border bg-background/70 text-xs text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-transparent group-data-[collapsible=icon]:bg-transparent"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Search className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate group-data-[collapsible=icon]:hidden">Search…</span>
              </span>
              <kbd className="rounded border border-border bg-background px-1 py-0.5 font-mono text-[10px] leading-none text-muted-foreground group-data-[collapsible=icon]:hidden">
                ⌘K
              </kbd>
            </SidebarMenuButton>
          </div>
        ) : null}

        <nav aria-label="Workspace apps" className="flex flex-1 flex-col">
          <SidebarNavGroup items={visibleWorkspaceItems} activePath={pathname} />
          <div className="mt-auto">
            <SidebarNavGroup label="System" items={SYSTEM_NAV_ITEMS} activePath={pathname} />
          </div>
        </nav>
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  );
}
