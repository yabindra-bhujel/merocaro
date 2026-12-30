import { CheckSquare } from "lucide-react";

import {
  WorkspaceEmptyState,
  WorkspaceFrame,
} from "~/shared/components/workspace-frame";

export function TasksView() {
  return (
    <WorkspaceFrame>
      <WorkspaceEmptyState
        icon={<CheckSquare className="size-4" />}
        title="Tasks"
        description="Your task workspace will live here. No tasks yet."
      />
    </WorkspaceFrame>
  );
}
