import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { expectAllScripted } from "../../../tests/helpers/fake-graph/expect-all-scripted";
import { graphErrorReply } from "../../../tests/helpers/fake-graph/graph-error-reply";
import { installFakeGraph } from "../../../tests/helpers/fake-graph/install-fake-graph";
import { networkError } from "../../../tests/helpers/fake-graph/network-error-reply";
import { throttledReply } from "../../../tests/helpers/fake-graph/throttled-reply";
import { sendViaGraph } from "./send-via-graph";

const SECRET = "client-secret-made-up-ABC123";
const setup = { credentials: { tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: SECRET }, mailbox: "Office@Firm.example" };
const msg = { to: ["alice@firm.example"], cc: ["bob@firm.example"], subject: "Your ZZ Test Pte. Ltd. documents", text: "Plain words", html: "<p>Rich words</p>" };
const sleeps: number[] = [];
const timing = { sleep: async (ms: number) => void sleeps.push(ms) };
const PATH = "/users/:mailbox/sendMail";

beforeEach(() => {
  clearTokenCache();
  sleeps.length = 0;
});
afterEach(() => expectAllScripted());

async function failure(promise: Promise<unknown>): Promise<AppError> {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(AppError);
  return err as AppError;
}

describe("sendViaGraph", () => {
  it("posts the message once from the shared mailbox, with the outbox id in an x- header", async () => {
    const fake = installFakeGraph().on("POST", PATH, { status: 202 });
    await sendViaGraph(setup, "outbox-id-1", { to: msg.to, cc: msg.cc, subject: msg.subject, text: msg.text }, timing);
    const posts = fake.calls("POST", PATH);
    expect(posts).toHaveLength(1);
    expect(posts[0]?.path).toBe("/users/Office@Firm.example/sendMail");
    expect(posts[0]?.headers.authorization).toBe("Bearer fake-token-1");
    expect(posts[0]?.body).toEqual({
      message: {
        subject: "Your ZZ Test Pte. Ltd. documents",
        body: { contentType: "Text", content: "Plain words" },
        toRecipients: [{ emailAddress: { address: "alice@firm.example" } }],
        ccRecipients: [{ emailAddress: { address: "bob@firm.example" } }],
        internetMessageHeaders: [{ name: "X-Oakportal-Outbox-Id", value: "outbox-id-1" }],
      },
      saveToSentItems: true,
    });
    expect(JSON.stringify(posts[0]?.body)).not.toMatch(/"from"|"sender"/i);
  });

  it("posts a mail with html as MIME, so the plain text goes with it, still once and with the outbox id", async () => {
    const fake = installFakeGraph().on("POST", PATH, { status: 202 });
    await sendViaGraph(setup, "outbox-id-3", msg, timing);
    const posts = fake.calls("POST", PATH);
    expect(posts).toHaveLength(1);
    expect(posts[0]?.headers["content-type"]).toBe("text/plain");
    const mime = Buffer.from(Buffer.from(posts[0]?.bytes ?? []).toString("ascii"), "base64").toString("utf8");
    expect(mime).toContain("Content-Type: multipart/alternative");
    expect(mime.indexOf("Content-Type: text/plain")).toBeLessThan(mime.indexOf("Content-Type: text/html"));
    expect(mime).toContain("Plain words");
    expect(mime).toContain("<p>Rich words</p>");
    expect(mime).toMatch(/^x-oakportal-outbox-id: outbox-id-3\r$/im);
    expect(mime).toMatch(/^From: Office@[Ff]irm\.example\r$/m);
  });

  it("sends the text as Text when there is no html, and an empty Cc list", async () => {
    const fake = installFakeGraph().on("POST", PATH, { status: 202 });
    await sendViaGraph(setup, "outbox-id-2", { to: ["alice@firm.example"], subject: "Hello", text: "Only text" }, timing);
    const message = (fake.calls("POST", PATH)[0]?.body as { message: { body: unknown; ccRecipients: unknown } }).message;
    expect(message.body).toEqual({ contentType: "Text", content: "Only text" });
    expect(message.ccRecipients).toEqual([]);
  });

  it("a 400 fails with a plain note that the mail was not sent, and no second send", async () => {
    const fake = installFakeGraph().on("POST", PATH, graphErrorReply(400, "ErrorInvalidRecipients"));
    const err = await failure(sendViaGraph(setup, "id", msg, timing));
    expect(err.code).toBe("MAIL_GRAPH_FAILED");
    expect(err.message).toBe("Microsoft 365 refused the email (400). It was not sent. Check the Microsoft 365 connector in Setup.");
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });

  it("a 403 fails with a plain note and no second send", async () => {
    const fake = installFakeGraph().on("POST", PATH, graphErrorReply(403, "ErrorAccessDenied"));
    const err = await failure(sendViaGraph(setup, "id", msg, timing));
    expect(err.message).toContain("refused the email (403)");
    expect(err.message).not.toContain("ErrorAccessDenied");
    expect(err.message).not.toContain("may have been sent");
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });

  it("a 429 is waited out and the same mail is sent again once, giving one 202", async () => {
    const fake = installFakeGraph().on("POST", PATH, [throttledReply(2, 429), { status: 202 }]);
    await sendViaGraph(setup, "id", msg, timing);
    expect(fake.calls("POST", PATH)).toHaveLength(2);
    expect(sleeps).toEqual([2000]);
  });

  it("a 429 that never clears fails as not sent", async () => {
    installFakeGraph().on("POST", PATH, throttledReply(1, 429));
    const err = await failure(sendViaGraph(setup, "id", msg, timing));
    expect(err.message).toContain("too busy (429). The email was not sent");
    expect(err.code).toBe("MAIL_GRAPH_FAILED");
  });

  it("a 504 is not tried again and says the mail may have been sent", async () => {
    const fake = installFakeGraph().on("POST", PATH, graphErrorReply(504, "ErrorTimeout"));
    const err = await failure(sendViaGraph(setup, "id", msg, timing));
    expect(err.message).toContain("The email may have been sent");
    expect(err.code).toBe("MAIL_GRAPH_MAYBE_SENT");
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });

  it("a timeout is not sent again and says the mail may have been sent", async () => {
    const fake = installFakeGraph().on("POST", PATH, () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    const err = await failure(sendViaGraph(setup, "id", msg, timing));
    expect(err.message).toContain("may have been sent");
    expect(err.code).toBe("MAIL_GRAPH_MAYBE_SENT");
    expect(fake.calls("POST", PATH)).toHaveLength(1);
    expect(sleeps).toEqual([]);
  });

  it("a dropped connection is not sent again and says the mail may have been sent", async () => {
    const fake = installFakeGraph().on("POST", PATH, networkError());
    const err = await failure(sendViaGraph(setup, "id", msg, timing));
    expect(err.message).toContain("may have been sent");
    expect(err.code).toBe("MAIL_GRAPH_MAYBE_SENT");
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });

  it.each(["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "EHOSTUNREACH", "ENETUNREACH", "UND_ERR_CONNECT_TIMEOUT", "CERT_HAS_EXPIRED", "DEPTH_ZERO_SELF_SIGNED_CERT", "ERR_TLS_CERT_ALTNAME_INVALID"])(
    "a request that never left the machine (%s) says the email was not sent",
    async (code) => {
      const fake = installFakeGraph().on("POST", PATH, () => {
        throw new TypeError("fetch failed", { cause: { code } });
      });
      const err = await failure(sendViaGraph(setup, "id", msg, timing));
      expect(err.code).toBe("MAIL_GRAPH_FAILED");
      expect(err.message).toContain("was not sent");
      expect(err.message).not.toContain("may have been sent");
      expect(fake.calls("POST", PATH)).toHaveLength(1);
    },
  );

  it.each(["ECONNRESET", "UND_ERR_SOCKET", "SOMETHING_NEW"])("a failure with cause %s may have been sent", async (code) => {
    installFakeGraph().on("POST", PATH, () => {
      throw new TypeError("fetch failed", { cause: { code } });
    });
    const err = await failure(sendViaGraph(setup, "id", msg, timing));
    expect(err.code).toBe("MAIL_GRAPH_MAYBE_SENT");
  });

  it("a failed sign-in sends nothing and its message never shows the secret", async () => {
    const fake = installFakeGraph();
    fake.tokenReply = graphErrorReply(401, "invalid_client");
    const err = await failure(sendViaGraph(setup, "id", msg, timing));
    expect(err.message).toContain("The email was not sent");
    expect(fake.requests.every((r) => r.kind === "token")).toBe(true);
    expect(err.code).toBe("MAIL_GRAPH_SIGN_IN");
    expect(err.message).not.toContain(SECRET);
  });

  it("sends a mail with files once as JSON with each file as a fileAttachment, even when it has html", async () => {
    const fake = installFakeGraph().on("POST", PATH, { status: 202 });
    const bytes = new TextEncoder().encode("%PDF-made-up");
    await sendViaGraph(setup, "outbox-id-4", msg, timing, [{ name: "A (signed).pdf", contentType: "application/pdf", bytes }]);
    const posts = fake.calls("POST", PATH);
    expect(posts).toHaveLength(1);
    expect(posts[0]?.headers["content-type"]).toBe("application/json");
    expect(posts[0]?.body).toMatchObject({
      message: {
        body: { contentType: "HTML", content: "<p>Rich words</p>" },
        attachments: [
          { "@odata.type": "#microsoft.graph.fileAttachment", name: "A (signed).pdf", contentType: "application/pdf", contentBytes: Buffer.from(bytes).toString("base64") },
        ],
      },
    });
  });
});
