import type { ReactNode } from "react";

interface WorkspaceFrameProps {
  children: ReactNode;
  className?: string;
}

export function WorkspaceFrame({ children, className }: WorkspaceFrameProps) {
  return (
    <div data-workspace-frame className={className ?? "flex h-full flex-col bg-background"}>
      {children}
    </div>
  );
}

interface WorkspaceEmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
}

export function WorkspaceEmptyState({ icon, title, description }: WorkspaceEmptyStateProps) {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <div className="flex max-w-sm flex-col items-center gap-2 text-center">
        <div
          className="mb-1 flex size-9 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground"
          aria-hidden="true"
        >
          {icon}
        </div>
        <h1 className="text-sm font-medium text-foreground">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
