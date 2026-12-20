// The download hosts data.gov.sg hands out: its own domains, or the one S3 bucket its presigned links point at. Only https, no
// credentials, no port. Same rules as Oakcloud's data-gov-sg client.
const DOWNLOAD_BUCKET_HOST = "s3.ap-southeast-1.amazonaws.com";
const DOWNLOAD_BUCKET_PATH_PREFIX = "/table-downloads-ingest.data.gov.sg/";

export function isAllowedAcraDownloadUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
  if (url.hostname.endsWith(".data.gov.sg")) return true;
  return url.hostname === DOWNLOAD_BUCKET_HOST && url.pathname.startsWith(DOWNLOAD_BUCKET_PATH_PREFIX);
}
