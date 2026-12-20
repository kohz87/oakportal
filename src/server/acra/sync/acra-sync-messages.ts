// The plain messages a failed sync saves. Fixed text: no database error, path, host name or link ever reaches the page.
export const ACRA_MESSAGES = {
  noDate: "data.gov.sg did not say when the collection was last updated.",
  link: "data.gov.sg did not prepare a download link for one of the datasets.",
  download: "One of the datasets could not be downloaded from data.gov.sg.",
  format: "One of the downloaded datasets was not in the expected format.",
  timeout: "A dataset download took too long and was stopped.",
  empty: "One of the downloaded datasets had no records, so nothing was replaced.",
  noneKept: "The download held no usable records, so nothing was replaced.",
  shrunk: "The download held far fewer records than the copy on file, so nothing was replaced.",
  generic: "The ACRA sync failed. Check the server log.",
} as const;
