import { afterEach, describe, expect, it, vi } from "vitest";

import { downloadBlob, downloadTextFile } from "./download";

describe("download helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("downloadBlob creates an object URL, clicks a temporary anchor, removes it, and revokes the URL", () => {
    const createObjectURL = vi.fn(() => "blob:mock-url");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    });

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const appendSpy = vi.spyOn(document.body, "appendChild");
    const removeSpy = vi.spyOn(document.body, "removeChild");

    const blob = new Blob(["hello"], { type: "text/plain" });
    downloadBlob(blob, "sample.txt");

    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(appendSpy).toHaveBeenCalledTimes(1);
    const anchor = appendSpy.mock.calls[0][0] as HTMLAnchorElement;
    expect(anchor.href).toBe("blob:mock-url");
    expect(anchor.download).toBe("sample.txt");
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledWith(anchor);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");

    vi.unstubAllGlobals();
  });

  it("downloadTextFile wraps text in a Blob with the given MIME type", () => {
    const createObjectURL = vi.fn((blob: Blob) => {
      void blob;
      return "blob:text-url";
    });
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    downloadTextFile("a,b\n1,2", "data.csv", "text/csv;charset=utf-8;");

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const createdBlob = createObjectURL.mock.calls[0][0] as Blob;
    expect(createdBlob).toBeInstanceOf(Blob);
    expect(createdBlob.type).toBe("text/csv;charset=utf-8;");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:text-url");

    vi.unstubAllGlobals();
  });
});
