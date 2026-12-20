// Fixed settings of the ACRA sync. The hosts are fixed: nothing here can be changed by env, so a bad env value cannot send
// the API key somewhere else.

export const ACRA_METADATA_URL = "https://api-production.data.gov.sg/v2/public/api/collections/2/metadata";
export const ACRA_DOWNLOAD_API_HOST = "https://api-open.data.gov.sg";

// Dataset ids of the "ACRA Information on Corporate Entities" collection (https://data.gov.sg/collections/2/view), one per
// first letter plus "Others". Same order as Oakcloud's DATASET_BY_LETTER (A to Z, then Others).
export const ACRA_DATASET_IDS: readonly string[] = [
  "d_8575e84912df3c28995b8e6e0e05205a",
  "d_3a3807c023c61ddfba947dc069eb53f2",
  "d_c0650f23e94c42e7a20921f4c5b75c24",
  "d_acbc938ec77af18f94cecc4a7c9ec720",
  "d_124a9bd407c7a25f8335b93b86e50fdd",
  "d_4526d47d6714d3b052eed4a30b8b1ed6",
  "d_b58303c68e9cf0d2ae93b73ffdbfbfa1",
  "d_fa2ed456cf2b8597bb7e064b08fc3c7c",
  "d_85518d970b8178975850457f60f1e738",
  "d_478f45a9c541cbe679ca55d1cd2b970b",
  "d_5573b0db0575db32190a2ad27919a7aa",
  "d_a2141adf93ec2a3c2ec2837b78d6d46e",
  "d_9af9317c646a1c881bb5591c91817cc6",
  "d_67e99e6eabc4aad9b5d48663b579746a",
  "d_5c4ef48b025fdfbc80056401f06e3df9",
  "d_181005ca270b45408b4cdfc954980ca2",
  "d_4130f1d9d365d9f1633536e959f62bb7",
  "d_2b8c54b2a490d2fa36b925289e5d9572",
  "d_df7d2d661c0c11a7c367c9ee4bf896c1",
  "d_72f37e5c5d192951ddc5513c2b134482",
  "d_0cc5f52a1f298b916f317800251057f3",
  "d_e97e8e7fc55b85a38babf66b0fa46b73",
  "d_af2042c77ffaf0db5d75561ce9ef5688",
  "d_1cd970d8351b42be4a308d628a6dd9d3",
  "d_31af23fdb79119ed185c256f03cb5773",
  "d_4e3db8955fdcda6f9944097bef3d2724",
  "d_300ddc8da4e8f7bdc1bfc62d0d99e2e7",
];

export const ACRA_IMPORT_BATCH_SIZE = 2000;
// The import beats the lock every this many rows read, since a mostly filtered dataset writes few batches.
export const ACRA_BEAT_EVERY_ROWS = 5000;
// A batch is one interactive transaction; the default 5 s is too short for a 2,000-row delete and insert.
export const ACRA_BATCH_TRANSACTION_TIMEOUT_MS = 60_000;
export const ACRA_REQUEST_TIMEOUT_MS = 30_000;
// Shorter than the lock expiry below, so a stalled download ends before its lock can be taken over.
export const ACRA_DOWNLOAD_TIMEOUT_MS = 10 * 60 * 1000;
export const ACRA_POLL_MAX_ATTEMPTS = 5;
// The sync lock is held while the run keeps refreshing its heartbeat (at least once per dataset batch). A heartbeat older than this means
// the process died (a restart, a crash), and the lock is free.
export const ACRA_SYNC_LOCK_STALE_MS = 15 * 60 * 1000;
// The swap of a finished snapshot (drop the older rows, save the state) is one transaction; deleting a full register takes longer than the default.
export const ACRA_COMMIT_TRANSACTION_TIMEOUT_MS = 5 * 60 * 1000;
// A run that kept fewer rows than this share of the previous count is refused, so a broken download cannot replace good records.
// The same share is checked for each dataset against its own last count; a dataset may also lose up to ACRA_DATASET_ALLOWANCE rows
// without being refused, so a tiny letter is not refused for losing a few companies.
export const ACRA_MIN_KEPT_RATIO = 0.9;
export const ACRA_DATASET_ALLOWANCE = 10;
// The company update refreshes the lock heartbeat once per this many companies.
export const ACRA_COMPANY_BEAT_EVERY = 25;

// A browser-like User-Agent keeps the request from being blocked by the WAF/CloudFront layers in front of the government endpoints.
export const ACRA_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

// What the sync may do, as "resource:action" keys for makeSystemCtx (the job and the Sync now action both use these).
export const ACRA_SYNC_GRANTS: readonly string[] = ["acra:update", "companies:update"];
