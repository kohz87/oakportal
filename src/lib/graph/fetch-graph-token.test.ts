import { afterEach, describe, expect, it } from "vitest";
import { expectAllScripted } from "../../../tests/helpers/fake-graph/expect-all-scripted";
import { installFakeGraph } from "../../../tests/helpers/fake-graph/install-fake-graph";
import { fetchGraphToken } from "./fetch-graph-token";
import { GraphError } from "./graph-error";

afterEach(() => expectAllScripted());

const credentials = { tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: "secret-made-up-ABC" };

describe("fetchGraphToken", () => {
  it("sends the secret to the login host only", async () => {
    const fake = installFakeGraph();
    await expect(fetchGraphToken(credentials)).resolves.toMatchObject({ token: "fake-token-1" });
    expect(fake.secretHosts()).toEqual(["login.microsoftonline.com"]);
  });

  it("follows no redirect: a 307 to another host is an error after exactly one request", async () => {
    const fake = installFakeGraph();
    fake.tokenReply = { status: 307, headers: { Location: "https://evil.example/collect" } };
    const err = await fetchGraphToken(credentials).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(GraphError);
    expect((err as GraphError).status).toBe(307);
    expect(fake.requests).toHaveLength(1);
    expect(fake.unscripted).toEqual([]);
    expect(fake.secretHosts()).toEqual(["login.microsoftonline.com"]);
  });

  it("treats every 3xx as an error", async () => {
    for (const status of [301, 302, 303, 308]) {
      const fake = installFakeGraph();
      fake.tokenReply = { status, headers: { Location: "https://evil.example/collect" } };
      await expect(fetchGraphToken(credentials)).rejects.toBeInstanceOf(GraphError);
      expect(fake.requests).toHaveLength(1);
    }
  });
});
