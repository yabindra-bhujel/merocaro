import { describe, expect, it, vi } from "vitest";

import {
  buildDriveFolderUrl,
  downloadSyncFile,
  findOrCreateSyncFolder,
  findSyncFile,
  GOOGLE_DRIVE_FOLDER_NAME,
  GOOGLE_DRIVE_SYNC_FILENAME,
  uploadSyncFile,
} from "./google-drive-client";

describe("google-drive-client", () => {
  it("findOrCreateSyncFolder returns existing folder when found", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ files: [{ id: "folder-1" }] }), {
        status: 200,
      }),
    );

    const folder = await findOrCreateSyncFolder("token-abc", fetchMock);

    expect(folder.id).toBe("folder-1");
    expect(folder.webViewLink).toBe(buildDriveFolderUrl("folder-1"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toContain(encodeURIComponent(`name = '${GOOGLE_DRIVE_FOLDER_NAME}'`));
  });

  it("findOrCreateSyncFolder creates merocaro folder when missing", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [] }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "folder-new",
            webViewLink: "https://drive.google.com/drive/folders/folder-new",
          }),
          { status: 200 },
        ),
      );

    const folder = await findOrCreateSyncFolder("token-abc", fetchMock);

    expect(folder.id).toBe("folder-new");
    expect(folder.webViewLink).toBe("https://drive.google.com/drive/folders/folder-new");
    const [, createInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(createInit.method).toBe("POST");
    expect(String(createInit.body)).toContain(GOOGLE_DRIVE_FOLDER_NAME);
  });

  it("findSyncFile searches inside the merocaro folder", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ files: [{ id: "file-123", modifiedTime: "2027-01-01T10:00:00.000Z" }] }),
          { status: 200 },
        ),
      );

    const file = await findSyncFile("token-abc", "folder-1", fetchMock);

    expect(file).toEqual({ id: "file-123", modifiedTime: "2027-01-01T10:00:00.000Z" });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain(encodeURIComponent("'folder-1' in parents"));
    expect(url).toContain(encodeURIComponent(GOOGLE_DRIVE_SYNC_FILENAME));
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer token-abc");
  });

  it("downloadSyncFile returns raw response body", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"ok":true}', { status: 200 }));

    const body = await downloadSyncFile("token-abc", "file-123", fetchMock);

    expect(body).toBe('{"ok":true}');
    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toContain("/file-123?alt=media");
  });

  it("uploadSyncFile uses POST with folder parent for new files and PATCH for existing files", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "new-id" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "existing-id" }), { status: 200 }));

    await uploadSyncFile("token-abc", '{"a":1}', "folder-1", null, fetchMock);
    await uploadSyncFile("token-abc", '{"a":2}', "folder-1", "existing-id", fetchMock);

    const [, createInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    const [updateUrl, updateInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(createInit.method).toBe("POST");
    expect(String(createInit.body)).toContain("folder-1");
    expect(updateInit.method).toBe("PATCH");
    expect(updateUrl).toContain("/existing-id?");
  });

  it("throws DriveAuthError on 401 responses", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("Unauthorized", { status: 401 }));

    await expect(findSyncFile("expired-token", "folder-1", fetchMock)).rejects.toThrow(
      /session expired/i,
    );
  });

  it("rejects unsafe folderId values before querying Drive API", async () => {
    const fetchMock = vi.fn();

    await expect(findSyncFile("token-abc", "bad'id", fetchMock)).rejects.toThrow(
      /invalid google drive identifier/i,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
