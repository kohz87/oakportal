export interface SentrowebTimeouts {
  /** Each page, click and short wait. */
  stepMs: number;
  /** The answer to a search, once it is confirmed. */
  resultMs: number;
}

export interface SentrowebSettings {
  baseUrl: string;
  accountId: string;
  username: string;
  password: string;
  timeouts?: Partial<SentrowebTimeouts>;
}

export interface SentrowebSearch {
  name: string;
  searchType: "INDIVIDUAL" | "ENTITY";
  /** The rest is only for an individual; null leaves the field blank. The country is one option of Sentroweb's list (toSentrowebCountry), the date YYYY-MM-DD. */
  country: string | null;
  dateOfBirth: string | null;
  gender: "MALE" | "FEMALE" | null;
  /** Also finds similar spellings, for an entity too. */
  fuzzy: boolean;
}

export interface SentrowebAnswer {
  /** The answer the page got, or null when it could not be read. */
  json: unknown;
  /** The headings of the result, such as "Special Interest Persons [0 matches]". */
  titles: string[];
  /** Sentroweb's own report, or null when it could not be saved. */
  pdf: Uint8Array | null;
  /** 1, or 0 when Sentroweb said that nothing is deducted (a name that was searched before). */
  credits: number;
}

export interface SentrowebSession {
  /** The credits on the account after signing in. */
  balance: number;
  search(search: SentrowebSearch, options?: { signal?: AbortSignal }): Promise<SentrowebAnswer>;
  /** Signs out and closes the browser. Never throws, and may be called twice. */
  close(): Promise<void>;
}
