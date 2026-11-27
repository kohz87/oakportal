import { parseUploadResponse, type UploadOutcome } from "./parse-upload-response";

const UPLOAD_PATH = "/setup/backup/import/upload";

// Sends the file as the raw request body (no multipart), so the server can stream it. Progress comes from XHR upload events.
export function sendOakcloudUpload(file: File, onProgress: (fraction: number) => void): Promise<UploadOutcome> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", UPLOAD_PATH);
    xhr.setRequestHeader("content-type", "application/octet-stream");
    xhr.setRequestHeader("x-oakbackup-name", encodeURIComponent(file.name));
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => resolve(parseUploadResponse(xhr.status, xhr.responseText));
    xhr.onerror = () => resolve({ ok: false, error: "The upload did not finish. Check the connection and try again." });
    xhr.send(file);
  });
}
