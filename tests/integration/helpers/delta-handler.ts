import type { RecordedRequest, FakeReply } from "../../helpers/fake-graph/fake-graph-types";
import { MAILBOX } from "./mailbox-address";

const GRAPH = "https://graph.microsoft.com/v1.0";

export interface FolderScript {
  /** The pages of a first read: pages[i] is answered for $skiptoken=i. */
  pages?: readonly unknown[][];
  /** The deltaLink token the last page ends with. */
  delta?: string;
  /** What a read that resumes from a deltaLink token returns, by token. */
  resume?: Readonly<Record<string, readonly unknown[]>>;
  /** Tokens answered with 410. */
  gone?: readonly string[];
  /** $skiptoken values (a saved nextLink) answered with 410. */
  goneSkip?: readonly number[];
  /** The status of a call that fails (every call). */
  failWith?: FakeReply;
  /** The page that fails (0 is the first request, 1 the second page). */
  failAtPage?: number;
}

// One handler for the delta route of any folder. It reads the folder from the path, and decides by query: $deltatoken resumes, $skiptoken pages.
export function deltaHandler(scripts: Readonly<Record<string, FolderScript>>): (request: RecordedRequest) => FakeReply {
  return (request) => {
    const folder = request.path.split("/")[4] ?? "";
    const script = scripts[folder] ?? {};
    if (script.failWith) return script.failWith;
    const base = GRAPH + "/users/" + MAILBOX + "/mailFolders/" + folder + "/messages/delta";
    const token = request.query.get("$deltatoken");
    if (token !== null) {
      if (script.gone?.includes(token)) return { status: 410, json: { error: { code: "syncStateNotFound", message: "gone" } } };
      return { json: { value: script.resume?.[token] ?? [], "@odata.deltaLink": base + "?$deltatoken=" + token + "n" } };
    }
    const index = Number(request.query.get("$skiptoken") ?? "0");
    if (script.goneSkip?.includes(index)) return { status: 410, json: { error: { code: "syncStateNotFound", message: "gone" } } };
    const pages = script.pages ?? [[]];
    if (script.failAtPage === index) return { status: 500, json: { error: { code: "InternalServerError", message: "boom" } } };
    const last = index >= pages.length - 1;
    return {
      json: { value: pages[index] ?? [], ...(last ? { "@odata.deltaLink": base + "?$deltatoken=" + (script.delta ?? "d1") } : { "@odata.nextLink": base + "?$skiptoken=" + (index + 1) }) },
    };
  };
}
