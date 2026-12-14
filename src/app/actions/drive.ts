"use server";

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  webViewLink: string;
  webContentLink?: string;
  iconLink?: string;
  thumbnailLink?: string;
}

export type DriveErrorCode =
  | "NO_KEY"
  | "INVALID_FOLDER"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "NETWORK"
  | "API_ERROR";

export interface DriveFilesResult {
  files: DriveFile[];
  errorCode?: DriveErrorCode;
  status?: number;
}

export async function fetchDriveFiles(folderId: string): Promise<DriveFilesResult> {
  const apiKey = process.env.GOOGLE_DRIVE_API_KEY;

  if (!apiKey) {
    console.warn("GOOGLE_DRIVE_API_KEY is not set. Cannot fetch folder contents from Google Drive API.");
    return { files: [], errorCode: "NO_KEY" };
  }

  if (!folderId || folderId.trim().length < 10) {
    console.warn("Invalid or missing folder ID:", folderId);
    return { files: [], errorCode: "INVALID_FOLDER" };
  }

  try {
    const fields = "files(id, name, mimeType, modifiedTime, webViewLink, webContentLink, iconLink, thumbnailLink)";
    const query = `'${folderId}' in parents and trashed = false`;
    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=${encodeURIComponent(fields)}&key=${apiKey}`;

    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error(`Google Drive API Error (${response.status}):`, errorText);

      if (response.status === 403) {
        return { files: [], errorCode: "FORBIDDEN", status: 403 };
      }
      if (response.status === 404) {
        return { files: [], errorCode: "NOT_FOUND", status: 404 };
      }
      return { files: [], errorCode: "API_ERROR", status: response.status };
    }

    const data = await response.json();
    return { files: Array.isArray(data.files) ? data.files : [] };
  } catch (error) {
    console.error("Error fetching drive files:", error instanceof Error ? error.message : error);
    return { files: [], errorCode: "NETWORK" };
  }
}
