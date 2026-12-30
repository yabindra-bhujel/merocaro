import { Settings } from "lucide-react";

import {
  WorkspaceEmptyState,
  WorkspaceFrame,
} from "~/shared/components/workspace-frame";

export function SettingsView() {
  return (
    <WorkspaceFrame>
      <WorkspaceEmptyState
        icon={<Settings className="size-4" />}
        title="Settings"
        description="Storage and workspace preferences will live here."
      />
    </WorkspaceFrame>
  );
}
