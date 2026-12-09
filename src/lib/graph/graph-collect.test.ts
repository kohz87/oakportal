import { afterEach, describe, expect, it } from "vitest";
import { expectAllScripted } from "../../../tests/helpers/fake-graph/expect-all-scripted";
import { installFakeGraph } from "../../../tests/helpers/fake-graph/install-fake-graph";
import { pagedReplies } from "../../../tests/helpers/fake-graph/paged-replies";
import { PAGE_LIMIT_CODE } from "./graph-constants";
import { GraphError } from "./graph-error";
import { graphCollect } from "./graph-collect";

afterEach(() => expectAllScripted());

const PATH = "/users/office@firm.example/mailFolders/inbox/messages/delta";
const DELTA = "https://graph.microsoft.com/v1.0" + PATH + "?$deltatoken=abc";

describe("graphCollect", () => {
  it("follows nextLink through every page and returns the deltaLink", async () => {
    const fake = installFakeGraph().on("GET", PATH, pagedReplies(PATH, [[{ id: "1" }, { id: "2" }], [{ id: "3" }], [{ id: "4" }]], DELTA));
    const result = await graphCollect<{ id: string }>("t", PATH);
    expect(result.items.map((item) => item.id)).toEqual(["1", "2", "3", "4"]);
    expect(result.deltaLink).toBe(DELTA);
    expect(fake.requests).toHaveLength(3);
  });

  it("returns a null deltaLink for an ordinary list", async () => {
    installFakeGraph().on("GET", PATH, pagedReplies(PATH, [[{ id: "1" }]]));
    expect((await graphCollect("t", PATH)).deltaLink).toBeNull();
  });

  it("sends the same extra headers on every page", async () => {
    const fake = installFakeGraph().on("GET", PATH, pagedReplies(PATH, [[1], [2]]));
    await graphCollect("t", PATH, { headers: { Prefer: "odata.maxpagesize=1" } });
    expect(fake.requests.map((r) => r.headers.prefer)).toEqual(["odata.maxpagesize=1", "odata.maxpagesize=1"]);
  });

  it("stops before a request when a nextLink leaves Graph", async () => {
    const fake = installFakeGraph().on("GET", PATH, { json: { value: [{ id: "1" }], "@odata.nextLink": "https://evil.example/steal?x=1" } });
    await expect(graphCollect("t", PATH)).rejects.toBeInstanceOf(GraphError);
    expect(fake.requests).toHaveLength(1);
  });

  it("refuses a deltaLink that is not on Graph", async () => {
    installFakeGraph().on("GET", PATH, { json: { value: [], "@odata.deltaLink": "https://evil.example/delta" } });
    await expect(graphCollect("t", PATH)).rejects.toBeInstanceOf(GraphError);
  });

  it("gives up on a loop of pages", async () => {
    installFakeGraph().on("GET", PATH, { json: { value: [], "@odata.nextLink": "https://graph.microsoft.com/v1.0" + PATH } });
    await expect(graphCollect("t", PATH)).rejects.toMatchObject({ status: 502, code: PAGE_LIMIT_CODE });
  });
});
