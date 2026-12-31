import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router";

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
  SidebarTrigger,
} from "~/components/ui/sidebar";
import { readHiddenNavIds, subscribeToPreferences } from "~/lib/preferences";

import {
  filterVisibleNavItems,
  SYSTEM_NAV_ITEMS,
  WORKSPACE_NAV_ITEMS,
} from "../config/navigation";
import { SidebarNavGroup } from "./sidebar-nav-group";

export function AppSidebar() {
  const { pathname } = useLocation();
  const [hiddenIds, setHiddenIds] = useState<string[]>(() =>
    readHiddenNavIds(),
  );

  useEffect(() => {
    return subscribeToPreferences(() => {
      setHiddenIds(readHiddenNavIds());
    });
  }, []);

  const visibleWorkspaceItems = useMemo(
    () => filterVisibleNavItems(WORKSPACE_NAV_ITEMS, new Set(hiddenIds)),
    [hiddenIds],
  );

  return (
    <Sidebar collapsible="icon" variant="sidebar">
      <SidebarHeader className="h-12 flex-row items-center justify-between border-b border-sidebar-border px-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <div className="flex items-center gap-2 overflow-hidden group-data-[collapsible=icon]:hidden">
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
        </div>

        <SidebarTrigger aria-label="Toggle sidebar" />
      </SidebarHeader>

      <SidebarContent className="scroll-region py-2">
        <nav aria-label="Workspace apps" className="flex flex-1 flex-col">
          <SidebarNavGroup
            items={visibleWorkspaceItems}
            activePath={pathname}
          />
          <div className="mt-auto">
            <SidebarNavGroup
              label="System"
              items={SYSTEM_NAV_ITEMS}
              activePath={pathname}
            />
          </div>
        </nav>
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  );
}
