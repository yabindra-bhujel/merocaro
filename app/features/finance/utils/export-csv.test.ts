import { describe, expect, it } from "vitest";

import { buildCsv, escapeCsvCell } from "./export-csv";

describe("export-csv", () => {
  it("escapes commas, quotes, and newlines", () => {
    expect(escapeCsvCell("plain")).toBe("plain");
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell("a,b")).toBe('"a,b"');
    expect(escapeCsvCell("line\nbreak")).toBe('"line\nbreak"');
  });

  it("builds csv rows", () => {
    expect(
      buildCsv([
        ["a", "b"],
        ["1", "2,3"],
      ]),
    ).toBe('a,b\n1,"2,3"');
  });
});
