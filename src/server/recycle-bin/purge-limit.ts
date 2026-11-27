// The most rows one purge run takes per kind, so "Purge all" and the nightly job stay bounded. The rest wait for the next run.
export const PURGE_BATCH_LIMIT = 500;
