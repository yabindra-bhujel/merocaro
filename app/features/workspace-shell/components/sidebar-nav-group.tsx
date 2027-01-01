import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "~/components/ui/sidebar";
import { cn } from "~/lib/utils";

import type { AppNavItem } from "../config/navigation";

interface SidebarNavGroupProps {
  label?: string;
  items: readonly AppNavItem[];
  activePath: string;
}

function isRouteActive(activePath: string, itemPath: string): boolean {
  return activePath === itemPath || activePath.startsWith(`${itemPath}/`);
}

const ACTIVE_ITEM_CLASS =
  "text-sidebar-foreground/80 [&>svg]:text-muted-foreground data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground data-active:[&>svg]:text-sidebar-accent-foreground data-active:hover:bg-sidebar-accent data-active:hover:text-sidebar-accent-foreground";

interface SidebarCollapsibleItemProps {
  item: AppNavItem;
  activePath: string;
}

function SidebarCollapsibleItem({ item, activePath }: SidebarCollapsibleItemProps) {
  const Icon = item.icon;
  const { state, isMobile, setOpenMobile } = useSidebar();
  const isChildRouteActive = Boolean(
    item.children?.some((child) => isRouteActive(activePath, child.to)),
  );
  const [isOpen, setIsOpen] = useState(isChildRouteActive);
  const [wasChildRouteActive, setWasChildRouteActive] = useState(isChildRouteActive);
  const submenuId = `sidebar-sub-${item.id}`;

  if (isChildRouteActive !== wasChildRouteActive) {
    setWasChildRouteActive(isChildRouteActive);
    if (isChildRouteActive) {
      setIsOpen(true);
    }
  }

  const activeParentClass = isChildRouteActive
    ? "font-medium text-sidebar-foreground group-data-[collapsible=icon]:bg-sidebar-accent group-data-[collapsible=icon]:text-sidebar-accent-foreground group-data-[collapsible=icon]:[&>svg]:text-sidebar-accent-foreground"
    : "text-sidebar-foreground/85 [&>svg]:text-muted-foreground";

  const closeMobile = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <SidebarMenuItem>
      {/* In icon-rail mode the submenu is hidden, so the parent icon links directly
          to its default route; in expanded mode it toggles the child dropdown. */}
      {state === "collapsed" && !isMobile ? (
        <SidebarMenuButton asChild tooltip={item.label} className={activeParentClass}>
          <Link to={item.to} aria-label={item.label}>
            <Icon aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        </SidebarMenuButton>
      ) : (
        <SidebarMenuButton
          type="button"
          tooltip={item.label}
          aria-expanded={isOpen}
          aria-controls={submenuId}
          onClick={() => setIsOpen((prev) => !prev)}
          className={cn("justify-between", activeParentClass)}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </span>
          <ChevronRight
            aria-hidden="true"
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground transition-transform duration-150",
              isOpen && "rotate-90",
            )}
          />
        </SidebarMenuButton>
      )}

      {isOpen ? (
        <SidebarMenuSub id={submenuId} className="mb-1.5">
          {item.children?.map((child) => {
            const ChildIcon = child.icon;
            const isChildActive = isRouteActive(activePath, child.to);

            return (
              <SidebarMenuSubItem key={child.id}>
                <SidebarMenuSubButton
                  asChild
                  isActive={isChildActive}
                  className={ACTIVE_ITEM_CLASS}
                >
                  <Link
                    to={child.to}
                    aria-label={child.label}
                    aria-current={isChildActive ? "page" : undefined}
                    onClick={closeMobile}
                  >
                    <ChildIcon aria-hidden="true" />
                    <span>{child.label}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            );
          })}
        </SidebarMenuSub>
      ) : null}
    </SidebarMenuItem>
  );
}

export function SidebarNavGroup({ label, items, activePath }: SidebarNavGroupProps) {
  const { isMobile, setOpenMobile } = useSidebar();
  const closeMobile = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <SidebarGroup>
      {label ? <SidebarGroupLabel>{label}</SidebarGroupLabel> : null}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const hasChildren = Boolean(item.children && item.children.length > 0);
            if (hasChildren) {
              return <SidebarCollapsibleItem key={item.id} item={item} activePath={activePath} />;
            }

            const Icon = item.icon;
            const isActive = isRouteActive(activePath, item.to);

            return (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive}
                  tooltip={item.label}
                  className={ACTIVE_ITEM_CLASS}
                >
                  <Link
                    to={item.to}
                    aria-label={item.label}
                    aria-current={isActive ? "page" : undefined}
                    onClick={closeMobile}
                  >
                    <Icon aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
