import type { PlaceValuePart } from "../types";

const SCALE_REFERENCE: readonly { unit: string; nepali: string; intl: string }[] = [
  { unit: "Thousand", nepali: "हजार", intl: "1 Thousand" },
  { unit: "Lakh", nepali: "लाख", intl: "100 Thousand" },
  { unit: "Crore", nepali: "करोड", intl: "10 Million" },
  { unit: "Arab", nepali: "अर्ब", intl: "1 Billion" },
  { unit: "Kharab", nepali: "खर्ब", intl: "100 Billion" },
];

interface PlaceValueSidebarProps {
  placeValues: readonly PlaceValuePart[] | null;
}

export function PlaceValueSidebar({ placeValues }: PlaceValueSidebarProps) {
  return (
    <aside className="flex flex-col divide-y divide-border bg-muted/5">
      <section aria-label="Place-value breakdown" className="p-4">
        <h2 className="text-xs font-semibold text-foreground">Place-value check</h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Quick zero-count verification in Nepal units
        </p>

        {placeValues && placeValues.length > 0 ? (
          <dl className="mt-3 divide-y divide-border overflow-hidden rounded-md border border-border bg-card text-xs">
            {placeValues.map((part) => (
              <div key={part.id} className="flex items-center justify-between px-3 py-2">
                <dt className="text-muted-foreground">
                  {part.labelEn}{" "}
                  <span className="text-[11px] text-muted-foreground/75">· {part.labelNe}</span>
                </dt>
                <dd className="font-mono font-semibold text-foreground tabular-nums">
                  {part.displayValue}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-3 rounded-md border border-border bg-card px-3 py-3 text-xs text-muted-foreground">
            {placeValues === null ? "Enter a valid number to see place values." : "Zero"}
          </p>
        )}
      </section>

      <section aria-label="Nepal numbering scale reference" className="p-4">
        <h2 className="text-xs font-semibold text-foreground">Nepal numbering scale</h2>
        <div className="mt-3 overflow-hidden rounded-md border border-border bg-card">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
                <th className="px-2.5 py-1.5 text-left font-medium">Unit</th>
                <th className="px-2.5 py-1.5 text-right font-medium">International</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {SCALE_REFERENCE.map((row) => (
                <tr key={row.unit}>
                  <td className="px-2.5 py-1.5 font-medium text-foreground">
                    1 {row.unit}{" "}
                    <span className="font-normal text-muted-foreground">· {row.nepali}</span>
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                    {row.intl}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </aside>
  );
}
