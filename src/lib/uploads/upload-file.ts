// A checked upload: the name the person gave it, its real MIME type, and its bytes.
export interface UploadFile {
  name: string;
  type: string;
  bytes: Uint8Array;
}
