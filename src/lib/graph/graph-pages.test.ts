import { afterEach, describe, expect, it } from "vitest";
import { expectAllScripted } from "../../../tests/helpers/fake-graph/expect-all-scripted";
import { installFakeGraph } from "../../../tests/helpers/fake-graph/install-fake-graph";
import { pagedReplies } from "../../../tests/helpers/fake-graph/paged-replies";
import { graphErrorReply } from "../../../tests/helpers/fake-graph/graph-error-reply";
import { GraphError } from "./graph-error";
import { graphPages, type GraphPage } from "./graph-pages";

afterEach(() => expectAllScripted());

const PATH = "/users/office@firm.example/mailFolders/inbox/messages/delta";
const DELTA = "https://graph.microsoft.com/v1.0" + PATH + "?$deltatoken=abc";
const next = (n: number) => "https://graph.microsoft.com/v1.0" + PATH + "?$skiptoken=" + n;

describe("graphPages", () => {
  it("hands out each page with the link to the next, and the deltaLink on the last", async () => {
    installFakeGraph().on("GET", PATH, pagedReplies(PATH, [[1, 2], [3], [4]], DELTA));
    const pages: GraphPage<number>[] = [];
    for await (const page of graphPages<number>("t", PATH)) pages.push(page);
    expect(pages).toEqual([
      { items: [1, 2], nextLink: next(1), deltaLink: null },
      { items: [3], nextLink: next(2), deltaLink: null },
      { items: [4], nextLink: null, deltaLink: DELTA },
    ]);
  });

  it("makes no request for the next page until the caller asks for it", async () => {
    const fake = installFakeGraph().on("GET", PATH, pagedReplies(PATH, [[1], [2], [3]]));
    const pages = graphPages<number>("t", PATH);
    await pages.next();
    expect(fake.requests).toHaveLength(1);
    await pages.return(undefined);
    expect(fake.requests).toHaveLength(1);
  });

  it("can start again from a saved nextLink after a later page fails", async () => {
    const fake = installFakeGraph().on("GET", PATH, (request) =>
      request.query.get("$skiptoken") === "2" ? graphErrorReply(500, "generalException") : pagedReplies(PATH, [[1], [2], [3]])(request),
    );
    let saved = PATH;
    await expect(
      (async () => {
        for await (const page of graphPages<number>("t", PATH, { retryStatuses: [] })) if (page.nextLink !== null) saved = page.nextLink;
      })(),
    ).rejects.toBeInstanceOf(GraphError);
    expect(saved).toBe(next(2));
    fake.on("GET", PATH, pagedReplies(PATH, [[1], [2], [3]]));
    const rest: number[] = [];
    for await (const page of graphPages<number>("t", saved)) rest.push(...page.items);
    expect(rest).toEqual([3]);
  });

  it("refuses a nextLink off Graph before handing it out", async () => {
    const fake = installFakeGraph().on("GET", PATH, { json: { value: [1], "@odata.nextLink": "https://evil.example/x" } });
    await expect(graphPages("t", PATH).next()).rejects.toBeInstanceOf(GraphError);
    expect(fake.requests).toHaveLength(1);
  });
});
