const CHUNK_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB chunks — safe for all reverse proxies & Cloudflare/Hostinger
const MAX_CLIENT_UPLOAD_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB

export interface UploadMediaResult {
  id: string;
  url: string;
  filename: string;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function generateUploadId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Uploads any media file up to 5 GB.
 * - Files <= 4 MB: single fast multipart POST to /api/media/upload
 * - Files > 4 MB: automatic 4 MB chunked streaming upload to /api/media/upload/chunk
 *   with automatic retry per chunk and live percentage progress callback.
 */
export async function uploadMediaFile(
  file: File,
  onProgress?: (percent: number, label: string) => void
): Promise<UploadMediaResult> {
  if (file.size <= 0) {
    throw new Error("Selected file is empty.");
  }
  if (file.size > MAX_CLIENT_UPLOAD_BYTES) {
    throw new Error(
      `File is too large (${formatBytes(file.size)}). Maximum allowed size is 5 GB.`
    );
  }

  // Fast path for small files (thumbnails, images, short clips <= 4 MB)
  if (file.size <= CHUNK_SIZE_BYTES) {
    onProgress?.(20, `Uploading ${formatBytes(file.size)}...`);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/media/upload", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    if (!res.ok || !data.url) {
      throw new Error(data.error || "Upload failed");
    }
    onProgress?.(100, "100%");
    return {
      id: String(data.id),
      url: String(data.url),
      filename: String(data.filename || file.name),
    };
  }

  // Chunked streaming path for large files (4 MB -> 5 GB)
  const uploadId = generateUploadId();
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE_BYTES);
  const totalLabel = formatBytes(file.size);

  let finalResult: UploadMediaResult | null = null;

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    const start = chunkIndex * CHUNK_SIZE_BYTES;
    const end = Math.min(start + CHUNK_SIZE_BYTES, file.size);
    const chunkBlob = file.slice(start, end);

    let responseData: Record<string, unknown> | null = null;
    let lastError = "Chunk upload failed";

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch("/api/media/upload/chunk", {
          method: "POST",
          headers: {
            "Content-Type": "application/octet-stream",
            "x-upload-id": uploadId,
            "x-filename": encodeURIComponent(file.name),
            "x-content-type": file.type || "application/octet-stream",
            "x-chunk-index": String(chunkIndex),
            "x-total-chunks": String(totalChunks),
            "x-total-size": String(file.size),
            "x-chunk-offset": String(start),
          },
          body: chunkBlob,
        });
        const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        if (res.ok) {
          responseData = data;
          break;
        }
        lastError = String(data.error || `Chunk ${chunkIndex + 1} failed (HTTP ${res.status})`);
        if (res.status < 500 && res.status !== 408 && res.status !== 429) {
          throw new Error(lastError);
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : "Network error during upload";
        if (attempt === 2) throw new Error(lastError);
      }
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
    }

    if (!responseData) {
      throw new Error(lastError);
    }

    const pct = Math.min(100, Math.round((end / file.size) * 100));
    onProgress?.(pct, `${pct}% (${formatBytes(end)} / ${totalLabel})`);

    if (responseData.done && responseData.url) {
      finalResult = {
        id: String(responseData.id),
        url: String(responseData.url),
        filename: String(responseData.filename || file.name),
      };
    }
  }

  if (!finalResult) {
    throw new Error("Upload finished without receiving final media URL.");
  }

  return finalResult;
}
