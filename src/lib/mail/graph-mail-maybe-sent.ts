import { GraphError } from "@/lib/graph/graph-error";
import { causeCodeOf } from "./cause-code-of";

// Causes (the code on err.cause, as Node's fetch reports them) where the request never reached Microsoft: DNS, a refused or unreachable
// connection, a connect timeout and a TLS certificate error all fail before any mail is handed over.
const NEVER_LEFT = new Set(["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "EHOSTUNREACH", "ENETUNREACH", "UND_ERR_CONNECT_TIMEOUT"]);
const CERT_CODE = /^(CERT_|ERR_TLS_CERT|DEPTH_ZERO_SELF_SIGNED_CERT|SELF_SIGNED_CERT|UNABLE_TO_(GET|VERIFY))/;

// True when a failed Graph send leaves it unknown whether Microsoft took the mail: a timeout, a dropped connection (anything that is
// not a GraphError) or a 5xx other than 503. A 429 or 503 (Graph did nothing), 4xx answers and a request that never left this machine
// (see NEVER_LEFT) are known not to have sent it. An unknown error counts as maybe sent.
export function graphMailMaybeSent(err: unknown): boolean {
  if (!(err instanceof GraphError)) {
    const code = causeCodeOf(err);
    return !(code !== undefined && (NEVER_LEFT.has(code) || CERT_CODE.test(code)));
  }
  return err.status >= 500 && err.status !== 503;
}
