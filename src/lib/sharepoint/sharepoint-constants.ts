import { UPLOAD_FRAGMENT_UNIT_BYTES } from "@/lib/graph/graph-constants";

// SharePoint filing names and limits.
export const SIGNED_FOLDER_NAME = "Signed documents";
export const AD_HOC_FOLDER_NAME = "Ad hoc signing";

// A name that clashes gets " (2)", " (3)" ... up to this number, then the filing needs a person.
export const MAX_NAME_ATTEMPTS = 50;

// A folder name never goes beyond SharePoint's limit for one segment.
export const MAX_SEGMENT_LENGTH = 255;

// A file name and its folders together stay under this many characters (Oakcloud's limit, relative-folder-path.ts; the library's own prefix is not counted).
export const MAX_PATH_LENGTH = 400;

// Uploads go through an upload session at every size, in fragments of this many bytes (a multiple of 320 KiB), each given this long to arrive: 5 MiB in
// 2 minutes needs only about 0.4 Mbit/s. After a failure the session is asked where it stands and the upload goes on from there, at most this many times
// in a row without progress.
export const UPLOAD_FRAGMENT_BYTES = 16 * UPLOAD_FRAGMENT_UNIT_BYTES;
export const UPLOAD_FRAGMENT_TIMEOUT_MS = 120_000;
export const UPLOAD_MAX_RESUMES = 5;

// The most folder pages one search or picker listing reads (200 items a page).
export const MAX_FOLDER_PAGES = 25;
export const FOLDER_PAGE_SIZE = 200;

// The fields read for every item.
export const ITEM_SELECT = "id,name,webUrl,size,folder,file,parentReference,createdBy";

// Filing jobs: how often a filing is tried before it is given up, how long a worker holds a filing, and how many a run takes per workspace.
export const FILING_MAX_ATTEMPTS = 6;
// The lease is renewed before every fragment, so it only has to outlast one fragment with its retries.
export const FILING_LEASE_MS = 15 * 60 * 1000;
export const FILING_BATCH_SIZE = 10;
// The wait before try n+1 is one minute doubled for every try so far, never more than an hour.
export const FILING_BACKOFF_BASE_MS = 60 * 1000;
export const FILING_BACKOFF_CAP_MS = 60 * 60 * 1000;

// Where a finalised generated document goes when its template has no route: the company's folder › "Generated documents" › the year (Singapore time).
export const GENERATED_FOLDER_NAME = "Generated documents";
