import { describe, expect, it } from "vitest";

import { buildCsv, escapeCsvCell } from "./export-csv";

describe("export-csv", () => {
  it("escapes commas, quotes, and newlines", () => {
    expect(escapeCsvCell("plain")).toBe("plain");
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell("a,b")).toBe('"a,b"');
    expect(escapeCsvCell("line\nbreak")).toBe('"line\nbreak"');
  });

  it("neutralizes spreadsheet formula triggers while preserving plain negative numbers", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(escapeCsvCell("-1+1")).toBe("'-1+1");
    expect(escapeCsvCell("@SUM(1+1)")).toBe("'@SUM(1+1)");
    expect(escapeCsvCell(' =HYPERLINK("https://example.com")')).toBe(
      '"\' =HYPERLINK(""https://example.com"")"',
    );
    expect(escapeCsvCell("-1250.50")).toBe("-1250.50");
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
