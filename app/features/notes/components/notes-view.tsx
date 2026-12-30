import { FileText } from "lucide-react";

import {
  WorkspaceEmptyState,
  WorkspaceFrame,
} from "~/shared/components/workspace-frame";

export function NotesView() {
  return (
    <WorkspaceFrame>
      <WorkspaceEmptyState
        icon={<FileText className="size-4" />}
        title="Notes"
        description="Your notes workspace will live here. No notes yet."
      />
    </WorkspaceFrame>
  );
}
