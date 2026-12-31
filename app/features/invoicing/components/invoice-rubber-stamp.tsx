import { useId } from "react";

import { cn } from "~/lib/utils";

/** Red rubber-stamp look (original SVG — not a bitmap asset). */
export function InvoiceRubberStamp({ label, className }: { label: string; className?: string }) {
  const filterId = useId().replace(/:/g, "");
  const stampColor = "#b42328";
  const wide = label.length > 5;

  return (
    <svg
      viewBox={wide ? "0 0 200 72" : "0 0 168 72"}
      className={cn("block shrink-0 opacity-[0.88]", className)}
      role="presentation"
      aria-hidden="true"
    >
      <defs>
        <filter
          id={`stamp-${filterId}`}
          x="-10%"
          y="-10%"
          width="120%"
          height="120%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.55"
            numOctaves="3"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="1.4"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
      <g filter={`url(#stamp-${filterId})`} color={stampColor}>
        <rect
          x="4"
          y="4"
          width={wide ? 192 : 160}
          height="64"
          rx="6"
          ry="6"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
        />
        <text
          x={wide ? 100 : 84}
          y="46"
          textAnchor="middle"
          fill="currentColor"
          fontSize={wide ? 26 : 30}
          fontWeight="700"
          fontFamily="Geist Variable, ui-sans-serif, system-ui, sans-serif"
          letterSpacing="0.14em"
        >
          {label}
        </text>
      </g>
    </svg>
  );
}
