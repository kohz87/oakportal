// Microsoft Graph and SharePoint limits and names. Sizes follow the Graph upload rules.
export const GRAPH_BASE_URL = "https://graph.microsoft.com/v1.0";
// The only prefix a token is ever sent to.
export const GRAPH_URL_PREFIX = GRAPH_BASE_URL + "/";
export const LOGIN_BASE_URL = "https://login.microsoftonline.com";
export const GRAPH_SCOPE = "https://graph.microsoft.com/.default";
export const GRAPH_TIMEOUT_MS = 30_000;

// The connection test must answer within about 45 s: one try per call (no retries), 8 s for the token, 7 s for each of up to three read
// parts and 15 s for the test email (a send is slower, and a send that times out cannot be told from one that went out).
export const CONNECTION_TEST_TOKEN_TIMEOUT_MS = 8_000;
export const CONNECTION_TEST_PART_TIMEOUT_MS = 7_000;
export const CONNECTION_TEST_SEND_TIMEOUT_MS = 15_000;

// A call is tried at most this many times; a wait before a retry never exceeds the cap.
// https://learn.microsoft.com/en-us/graph/throttling (429 and 503 or 504 answers carry Retry-After).
export const GRAPH_MAX_ATTEMPTS = 3;
export const GRAPH_RETRY_WAIT_CAP_MS = 30_000;
export const GRAPH_RETRY_DEFAULT_WAIT_MS = 1_000;
// A 504 means the answer was lost, not that nothing happened, so only a call that is safe to repeat (GET, PUT, DELETE) is tried again on it.
// A POST or PATCH (send mail, create an event) is tried again on 429 and 503 only, where Graph did not act.
export const GRAPH_RETRY_STATUSES_SAFE: readonly number[] = [429, 503, 504];
export const GRAPH_RETRY_STATUSES_UNSAFE: readonly number[] = [429, 503];

// A paged read stops (with an error) after this many pages, so a loop in the answers cannot run for ever.
export const GRAPH_MAX_PAGES = 500;

// Files up to this size use one simple PUT. Larger files use an upload session.
export const SMALL_UPLOAD_MAX_BYTES = 4 * 1024 * 1024;

// Upload fragments must be a multiple of 320 KiB and less than 60 MiB.
export const UPLOAD_FRAGMENT_UNIT_BYTES = 320 * 1024;
export const UPLOAD_FRAGMENT_LIMIT_BYTES = 60 * 1024 * 1024;
export const DEFAULT_FRAGMENT_BYTES = 32 * UPLOAD_FRAGMENT_UNIT_BYTES; // 10 MiB

// A cached token is refreshed this long before it expires.
export const TOKEN_REFRESH_MARGIN_MS = 5 * 60 * 1000;

// Every client folder lives under this folder of the document library.
export const ROOT_FOLDER_NAME = "Clients";
