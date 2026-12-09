import { describe, expect, it } from "vitest";
import { chooseMailTransport } from "./choose-mail-transport";

const graph = { connectorId: "connector-1", credentials: { tenantId: "t", clientId: "c", clientSecret: "s" }, mailbox: "office@firm.example" };

describe("chooseMailTransport", () => {
  // MAIL_MODE (unset, outbox, smtp) against the connector (no setup, or enabled with Send email on and a mailbox).
  it.each([
    [undefined, null, "outbox"],
    ["", null, "outbox"],
    ["outbox", null, "outbox"],
    ["smtp", null, "smtp"],
    [undefined, graph, "graph"],
    ["", graph, "graph"],
    ["smtp", graph, "graph"],
    ["SMTP ", graph, "graph"],
    ["outbox", graph, "outbox"],
    [" Outbox", graph, "outbox"],
  ])("MAIL_MODE %j with the Microsoft 365 setup %j gives %s", (mode, setup, expected) => {
    expect(chooseMailTransport(mode, setup).kind).toBe(expected);
  });

  it("carries the setup it chose Graph with", () => {
    expect(chooseMailTransport(undefined, graph)).toEqual({ kind: "graph", setup: graph });
  });

  it("refuses an unknown MAIL_MODE, as before", () => {
    expect(() => chooseMailTransport("pigeon", null)).toThrow(/MAIL_MODE must be/);
    expect(() => chooseMailTransport("pigeon", graph)).toThrow(/MAIL_MODE must be/);
  });
});
