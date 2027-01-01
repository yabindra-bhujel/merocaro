import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoiceRubberStamp } from "./invoice-rubber-stamp";

describe("InvoiceRubberStamp", () => {
  it("renders the label inside an SVG stamp", () => {
    render(<InvoiceRubberStamp label="PAID" />);
    expect(screen.getByText("PAID")).toBeInTheDocument();
  });

  it("uses a wider viewBox for longer labels", () => {
    const { container, rerender } = render(<InvoiceRubberStamp label="PAID" />);
    const paidSvg = container.querySelector("svg");
    expect(paidSvg?.getAttribute("viewBox")).toBe("0 0 168 72");

    rerender(<InvoiceRubberStamp label="OVERDUE" />);
    const overdueSvg = container.querySelector("svg");
    expect(overdueSvg?.getAttribute("viewBox")).toBe("0 0 200 72");
  });
});
