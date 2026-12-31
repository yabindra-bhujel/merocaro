import {
  Database,
  ExternalLink,
  FileJson,
  Lock,
  MessageSquare,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router";

import { APP_VERSION } from "~/lib/app-version";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

const GITHUB_REPO_URL = "https://github.com/yabindra-bhujel/merocaro";
const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;

export function AboutView() {
  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <header className="flex h-12 shrink-0 items-center border-b border-border px-4">
        <h1 className="text-sm font-semibold text-foreground">About &amp; Privacy</h1>
      </header>

      <div className="scroll-region min-h-0 flex-1">
        <div className="w-full space-y-8 p-4 sm:p-6">
          {/* Overview */}
          <section aria-label="About merocaro" className="space-y-3">
            <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
              About
            </h2>
            <div className="space-y-2 rounded-lg border border-border bg-card p-4">
              <p className="text-sm font-medium text-foreground">
                merocaro is a free, local-first utility workspace built for Nepal.
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                It brings together a BS/AD Nepali calendar, date converter, age &amp; duration
                calculator, personal budget &amp; hisab tracker, salary &amp; income tax estimator,
                VAT &amp; TDS calculator, loan EMI &amp; interest calculator, and Markdown notes —
                all in one place with no account required.
              </p>
            </div>
          </section>

          {/* Privacy */}
          <section aria-label="Privacy and data storage" className="space-y-3">
            <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
              Privacy &amp; Data
            </h2>
            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              <div className="flex items-start gap-3 px-4 py-3.5">
                <Database
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-foreground">
                    Stored locally on your device
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Your notes, budgets, recurring items, hisab records, and preferences are saved
                    inside your browser using SQLite (OPFS) and local storage.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 px-4 py-3.5">
                <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-foreground">
                    No accounts, no server uploads
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Financial entries, salary inputs, and personal notes are never sent to a backend
                    server, sold, or shared with third parties.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 px-4 py-3.5">
                <FileJson
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-foreground">
                    Backups stay in your control
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Clearing browser site data deletes local data. Visit{" "}
                    <Link
                      to="/settings"
                      className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
                    >
                      Settings
                    </Link>{" "}
                    to enable persistent storage or export and import JSON backups anytime.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Transparency & Disclaimer */}
          <section aria-label="Open source and disclaimer" className="space-y-3">
            <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
              License &amp; Disclaimer
            </h2>
            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              <div className="flex items-start gap-3 px-4 py-3.5">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-foreground">
                    Open source (GNU AGPL-3.0)
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    The source code is public on{" "}
                    <a
                      href={GITHUB_REPO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-4 hover:text-primary"
                    >
                      GitHub
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                    .
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 px-4 py-3.5">
                <MessageSquare
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-foreground">Feedback &amp; bugs</div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Found a bug or have a suggestion? Open an issue on{" "}
                    <a
                      href={GITHUB_ISSUES_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-4 hover:text-primary"
                    >
                      GitHub Issues
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                    .
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 px-4 py-3.5">
                <Scale
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-foreground">Informational estimates</div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Tax, VAT/TDS, loan EMI, and interest calculations are provided for convenience
                    and planning only. Verify official rates and figures with relevant authorities
                    or a qualified advisor before filing or making financial decisions.
                  </p>
                </div>
              </div>
            </div>
          </section>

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
