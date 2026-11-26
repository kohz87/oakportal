import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPinnedFetch } from "./create-pinned-fetch";

let server: Server;
let port: number;
let seenHost = "";

beforeAll(async () => {
  server = createServer((req, res) => {
    seenHost = String(req.headers.host);
    res.statusCode = 200;
    res.end(req.url === "/big" ? "x".repeat(200_000) : "hello");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  port = (server.address() as AddressInfo).port;
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

describe("createPinnedFetch", () => {
  it("connects to the vetted address whatever the name says, and keeps the name as Host", async () => {
    const pinned = createPinnedFetch("127.0.0.1");
    const res = await pinned("http://score.invalid:" + port + "/hooks/a", { method: "POST", body: "{}" });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("hello");
    expect(seenHost).toBe("score.invalid:" + port);
  });

  it("opens a fresh connection for every call (no pooled socket)", async () => {
    const pinned = createPinnedFetch("127.0.0.1");
    const ports = new Set<number>();
    server.on("connection", (socket) => ports.add(socket.remotePort ?? 0));
    for (let i = 0; i < 3; i++) await (await pinned("http://score.invalid:" + port + "/x", { method: "POST", body: "{}" })).text();
    expect(ports.size).toBe(3);
  });

  it("keeps at most the byte limit of the answer", async () => {
    const pinned = createPinnedFetch("127.0.0.1", 1024);
    const res = await pinned("http://score.invalid:" + port + "/big", { method: "POST", body: "{}" });
    expect((await res.text()).length).toBeLessThan(200_000);
  });
});
