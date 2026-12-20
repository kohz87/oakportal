import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
import { encodeRgbaPng } from "@/server/esigning/public/encode-rgba-png";
import { responseAnswerText } from "@/server/forms/response-answer-text";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { socketIpHeaders } from "./helpers/socket-ip-headers";

// Drawn and typed signatures through the real public post. Every name is made up.
// A drawn picture: noise, so it is well over the 5,000 characters a text answer is cut to, and it has ink.
function drawn(side: number): string {
  const rgba = new Uint8Array(side * side * 4);
  const noise = randomBytes(rgba.length);
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = noise[i]!;
    rgba[i + 1] = noise[i + 1]!;
    rgba[i + 2] = noise[i + 2]!;
    rgba[i + 3] = 255;
  }
  return "data:image/png;base64," + Buffer.from(encodeRgbaPng(side, side, rgba)).toString("base64");
}

let workspaceId = "";
let formId = "";
let publicId = "";
const workspaces: string[] = [];

beforeAll(async () => {
  const made = await createTestWorkspace(db, "signature");
  workspaceId = made.workspaceId;
  workspaces.push(workspaceId);
  publicId = "sg-" + randomBytes(6).toString("hex");
  const form = await db.form.create({ data: { workspaceId, title: "ZZ UX TEST signature", slug: "zz-" + randomBytes(4).toString("hex"), publicId, status: "PUBLISHED" } });
  formId = form.id;
  await db.formField.create({ data: { workspaceId, formId, position: 1, key: "sign", type: "SIGNATURE", label: "Sign here", isRequired: true } });
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function postTo(path: string, pairs: [string, string][]) {
  const body = new URLSearchParams(pairs).toString();
  const request = new Request("http://forms.test/f/" + publicId + path, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", "content-length": String(Buffer.byteLength(body)), ...socketIpHeaders("203.0.113." + (1 + Math.floor(Math.random() * 250))) },
    body,
  });
  return submitPost(request, { params: Promise.resolve({ publicId }) });
}

async function submit(pairs: [string, string][]) {
  const response = await postTo("/submit", pairs);
  const done = new URL(response.headers.get("location") ?? "", "http://forms.test").searchParams.get("done") === "1";
  const row = await db.formSubmission.findFirst({ where: { formId }, orderBy: { submittedAt: "desc" } });
  return { done, answer: ((row?.answers ?? {}) as Record<string, unknown>).sign };
}

describe("a drawn signature on the public form", () => {
  it("stores the picture as a clean data:image/png answer, whole, not cut to the length of a text answer", async () => {
    const picture = drawn(40);
    expect(picture.length).toBeGreaterThan(5000);
    const { done, answer } = await submit([["signature-image:sign", picture]]);
    expect(done).toBe(true);
    expect(String(answer).startsWith("data:image/png;base64,")).toBe(true);
    expect(String(answer).length).toBeGreaterThan(5000);
    expect(responseAnswerText(answer, "SIGNATURE")).toBe("Drawn signature");
  });

  it("still takes a typed name, and the typed name wins over a picture", async () => {
    expect((await submit([["answer:sign", "Made Up Person"]])).answer).toBe("Made Up Person");
    expect((await submit([["answer:sign", "Typed Wins"], ["signature-image:sign", drawn(10)]])).answer).toBe("Typed Wins");
  });

  it("refuses a picture that is not a PNG, an oversize picture and a blank one", async () => {
    expect((await submit([["signature-image:sign", "data:image/jpeg;base64,/9j/AA=="]])).done).toBe(false);
    expect((await submit([["signature-image:sign", "data:image/png;base64," + "A".repeat(900_000)]])).done).toBe(false);
    const blank = "data:image/png;base64," + Buffer.from(encodeRgbaPng(20, 20, new Uint8Array(20 * 20 * 4))).toString("base64");
    expect((await submit([["signature-image:sign", blank]])).done).toBe(false);
  });

  it("a refused picture is never kept cut to 5,000 characters on the draft", async () => {
    const response = await postTo("/submit", [["signature-image:sign", "data:image/jpeg;base64," + "A".repeat(20_000)]]);
    const token = new URL(response.headers.get("location") ?? "", "http://forms.test").searchParams.get("draft") ?? "";
    const draft = token ? await db.formDraft.findFirst({ where: { formId }, orderBy: { updatedAt: "desc" } }) : null;
    expect(JSON.stringify(draft?.answers ?? {})).not.toContain("data:image");
  });

  it("asks for a signature when the question is required and nothing is given", async () => {
    expect((await submit([])).done).toBe(false);
  });
});
