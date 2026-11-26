// Microsoft Graph and SharePoint limits and names. Sizes follow the Graph upload rules.
export const GRAPH_BASE_URL = "https://graph.microsoft.com/v1.0";
export const LOGIN_BASE_URL = "https://login.microsoftonline.com";
export const GRAPH_SCOPE = "https://graph.microsoft.com/.default";
export const GRAPH_TIMEOUT_MS = 30_000;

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
