import { ExternalLink } from "lucide-react";
import { Fragment } from "react";
import { Link } from "react-router";

import { APP_VERSION } from "~/lib/app-version";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { ABOUT_OVERVIEW, ABOUT_SECTIONS, type AboutDescriptionPart } from "../data/about-content";

function renderDescriptionPart(part: AboutDescriptionPart, index: number) {
  if (typeof part === "string") {
    return <Fragment key={index}>{part}</Fragment>;
  }

  if (part.kind === "internal") {
    return (
      <Link
        key={index}
        to={part.to}
        className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
      >
        {part.label}
      </Link>
    );
  }

  return (
    <a
      key={index}
      href={part.href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-4 hover:text-primary"
    >
      {part.label}
      <ExternalLink className="size-3" aria-hidden="true" />
    </a>
  );
}

export function AboutView() {
  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <header className="flex h-12 shrink-0 items-center border-b border-border px-4">
        <h1 className="text-sm font-semibold text-foreground">About &amp; Privacy</h1>
      </header>

      <div className="scroll-region min-h-0 flex-1">
        <div className="w-full space-y-8 p-4 sm:p-6">
          <section aria-label="About merocaro" className="space-y-3">
            <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
              About
            </h2>
            <div className="space-y-2 rounded-lg border border-border bg-card p-4">
              <p className="text-sm font-medium text-foreground">{ABOUT_OVERVIEW.lead}</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {ABOUT_OVERVIEW.description}
              </p>
            </div>
          </section>

          {ABOUT_SECTIONS.map((section) => (
            <section key={section.id} aria-label={section.ariaLabel} className="space-y-3">
              <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                {section.heading}
              </h2>
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.id} className="flex items-start gap-3 px-4 py-3.5">
                      <Icon
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <div className="space-y-0.5">
                        <div className="text-sm font-medium text-foreground">{item.title}</div>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {item.description.map(renderDescriptionPart)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          <footer className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-4 font-mono text-[11px] text-muted-foreground tabular-nums">
            <span>merocaro v{APP_VERSION}</span>
            <span aria-hidden="true">·</span>
            <Link to="/settings" className="font-sans hover:text-foreground">
              Settings
            </Link>
          </footer>
        </div>
      </div>
    </WorkspaceFrame>
  );
}
