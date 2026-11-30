import * as tls from "node:tls";
import { isIP } from "node:net";
import { isListedScoreOrigin } from "./is-listed-score-origin";
import { loadScoreCa } from "./load-score-ca";

export interface ScoreTlsOptions {
  ca?: string[];
  servername?: string;
  rejectUnauthorized: true;
}

// TLS options for one https call. Only a call to a listed SCORE_TRIGGER_ORIGINS origin gets Score's own CA, and it is added to
// the normal roots rather than replacing them (an explicit `ca` replaces Node's store, so the default store, including
// NODE_EXTRA_CA_CERTS, is listed again here). Everything else keeps default trust. Verification stays on: the server name is
// the URL's host when that is a name, and for an IP address Node matches it against the certificate's IP SAN.
export function buildScoreTlsOptions(
  url: URL,
  env: Record<string, string | undefined>,
  load: (path: string) => string = loadScoreCa,
): ScoreTlsOptions {
  const host = url.hostname.replace(/^\[(.*)\]$/, "$1");
  const options: ScoreTlsOptions = { rejectUnauthorized: true };
  if (isIP(host) === 0) options.servername = host;
  const caFile = env.SCORE_CA_FILE;
  if (caFile && isListedScoreOrigin(url, env)) {
    // getCACertificates exists from Node 22.15; older runtimes fall back to the bundled Mozilla roots.
    const getDefault = (tls as unknown as { getCACertificates?: (type: "default") => string[] }).getCACertificates;
    options.ca = [...(getDefault?.("default") ?? tls.rootCertificates), load(caFile)];
  }
  return options;
}
