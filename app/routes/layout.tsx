import { Outlet } from "react-router";

import { AppShell } from "~/features/workspace-shell";

export default function WorkspaceLayoutRoute() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
