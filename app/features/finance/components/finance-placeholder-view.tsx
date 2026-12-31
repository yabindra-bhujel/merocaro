import { WorkspaceFrame } from "~/shared/components/workspace-frame";

interface FinancePlaceholderViewProps {
  title: string;
  description: string;
}

/**
 * Shared placeholder screen for upcoming Finance tools so sidebar routes work
 * cleanly until each calculator is implemented.
 */
export function FinancePlaceholderView({
  title,
  description,
}: FinancePlaceholderViewProps) {
  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center border-b border-border px-4">
        <h1 className="text-sm font-semibold text-foreground">{title}</h1>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
          Coming soon
        </span>
        <h2 className="mt-3 text-base font-semibold text-foreground">
          {title}
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
          {description}
        </p>
      </div>
    </WorkspaceFrame>
  );
}
