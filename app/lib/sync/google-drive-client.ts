export const GOOGLE_DRIVE_FILE_SCOPE = "https://www.googleapis.com/auth/drive.file";
export const GOOGLE_DRIVE_FOLDER_NAME = import.meta.env.PROD ? "merocaro" : "merocaro-dev";
export const GOOGLE_DRIVE_SYNC_FILENAME = "merocaro-backup-sync-v1.json";

const DRIVE_FILES_API = "https://www.googleapis.com/drive/v3/files";
const DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3/files";
const DRIVE_FOLDER_MIME = "application/vnd.google-apps.folder";
const SAFE_DRIVE_ID_RE = /^[A-Za-z0-9_-]+$/;

export interface DriveFileMeta {
  id: string;
  modifiedTime?: string;
  webViewLink?: string;
}

interface DriveFileListResponse {
  files?: DriveFileMeta[];
}

export class DriveAuthError extends Error {
  constructor(message = "Google Drive session expired. Please reconnect and try again.") {
    super(message);
    this.name = "DriveAuthError";
  }
}

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

function defaultFetch(): FetchLike {
  return globalThis.fetch.bind(globalThis);
}

function assertSafeDriveId(id: string): string {
  if (!SAFE_DRIVE_ID_RE.test(id)) {
    throw new Error("Invalid Google Drive identifier.");
  }
  return id;
}

export function buildDriveFolderUrl(folderId: string): string {
  return `https://drive.google.com/drive/folders/${encodeURIComponent(folderId)}`;
}

async function ensureOk(response: Response, action: string): Promise<void> {
  if (response.ok) {
    return;
  }

  let detail: string;
  try {
    detail = (await response.text()).slice(0, 240);
  } catch {
    detail = "";
  }

  if (response.status === 401) {
    throw new DriveAuthError();
  }

  throw new Error(
    detail
      ? `Google Drive ${action} failed (${response.status}): ${detail}`
      : `Google Drive ${action} failed (${response.status}).`,
  );
}

export async function findOrCreateSyncFolder(
  accessToken: string,
  fetchImpl: FetchLike = defaultFetch(),
): Promise<DriveFileMeta> {
  const query = encodeURIComponent(
    `name = '${GOOGLE_DRIVE_FOLDER_NAME}' and mimeType = '${DRIVE_FOLDER_MIME}' and 'root' in parents and trashed = false`,
  );
  const listUrl = `${DRIVE_FILES_API}?q=${query}&fields=files(id,modifiedTime,webViewLink)&pageSize=5`;

  const listResponse = await fetchImpl(listUrl, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  await ensureOk(listResponse, "folder lookup");

  const payload = (await listResponse.json()) as DriveFileListResponse;
  const existing = payload.files?.[0];
  if (existing?.id) {
    return {
      ...existing,
      webViewLink: existing.webViewLink || buildDriveFolderUrl(existing.id),
    };
  }

  const createResponse = await fetchImpl(`${DRIVE_FILES_API}?fields=id,modifiedTime,webViewLink`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json; charset=UTF-8",
    },
    body: JSON.stringify({
      name: GOOGLE_DRIVE_FOLDER_NAME,
      mimeType: DRIVE_FOLDER_MIME,
    }),
  });
  await ensureOk(createResponse, "folder create");

  const created = (await createResponse.json()) as DriveFileMeta;
  return {
    ...created,
    webViewLink: created.webViewLink || buildDriveFolderUrl(created.id),
  };
}

export async function findSyncFile(
  accessToken: string,
  folderId: string,
  fetchImpl: FetchLike = defaultFetch(),
): Promise<DriveFileMeta | null> {
  const safeFolderId = assertSafeDriveId(folderId);
  const query = encodeURIComponent(
    `name = '${GOOGLE_DRIVE_SYNC_FILENAME}' and '${safeFolderId}' in parents and trashed = false`,
  );
  const url = `${DRIVE_FILES_API}?q=${query}&fields=files(id,modifiedTime,webViewLink)&pageSize=5`;

  const response = await fetchImpl(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  await ensureOk(response, "lookup");

  const payload = (await response.json()) as DriveFileListResponse;
  const first = payload.files?.[0];
  return first?.id ? first : null;
}

export async function downloadSyncFile(
  accessToken: string,
  fileId: string,
  fetchImpl: FetchLike = defaultFetch(),
): Promise<string> {
  const url = `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?alt=media`;
  const response = await fetchImpl(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  await ensureOk(response, "download");
  return response.text();
}

function buildMultipartBody(
  metadata: Record<string, unknown>,
  contentJson: string,
  boundary: string,
): string {
  return [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify(metadata),
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    contentJson,
    `--${boundary}--`,
  ].join("\r\n");
}

function createMultipartBoundary(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `merocaro_${hex}`;
  }
  return `merocaro_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
}

export async function uploadSyncFile(
  accessToken: string,
  contentJson: string,
  folderId: string,
  existingFileId?: string | null,
  fetchImpl: FetchLike = defaultFetch(),
): Promise<DriveFileMeta> {
  const boundary = createMultipartBoundary();
  const metadata = existingFileId
    ? { name: GOOGLE_DRIVE_SYNC_FILENAME }
    : { name: GOOGLE_DRIVE_SYNC_FILENAME, parents: [folderId] };

  const url = existingFileId
    ? `${DRIVE_UPLOAD_API}/${encodeURIComponent(existingFileId)}?uploadType=multipart&fields=id,modifiedTime,webViewLink`
    : `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id,modifiedTime,webViewLink`;

  const response = await fetchImpl(url, {
    method: existingFileId ? "PATCH" : "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body: buildMultipartBody(metadata, contentJson, boundary),
  });
  await ensureOk(response, "upload");

  return (await response.json()) as DriveFileMeta;
}
