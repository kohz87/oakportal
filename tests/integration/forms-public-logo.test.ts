import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { storeFile } from "@/lib/storage/store-file";
import { GET as logoGet } from "@/app/(public)/f/[publicId]/logo/route";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

// A made-up 1 by 1 transparent PNG, and bytes that are not an image at all.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const NOT_AN_IMAGE = Buffer.from("this is a text file, not a logo");

let storageDir: string;
const workspaces: string[] = [];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-logo-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
});

// A workspace with a logo (or none) and a published form on it. Options set the form's own settings.
async function formWith(label: string, options: { logo?: Buffer | null; status?: "PUBLISHED" | "DRAFT" | "ARCHIVED"; hideLogo?: boolean } = {}) {
  const { workspaceId, ctx } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  if (options.logo) {
    const stored = await storeFile(ctx, { name: "logo.png", mimeType: "image/png", bytes: options.logo });
    await db.workspaceLetterhead.create({ data: { workspaceId, logoFileId: stored.id } });
  }
  const form = await db.form.create({
    data: {
      workspaceId,
      title: "Kopi Lane Holdings onboarding",
      slug: "logo-" + randomBytes(4).toString("hex"),
      publicId: "lg-" + randomBytes(6).toString("hex"),
      status: options.status ?? "PUBLISHED",
      settings: (options.hideLogo ? { hideLogo: true } : {}) as never,
    },
  });
  return form.publicId;
}

const get = (publicId: string) => logoGet(new Request("http://forms.test/f/" + publicId + "/logo"), { params: Promise.resolve({ publicId }) });

describe("public form logo", () => {
  it("answers 404 for an unknown id", async () => {
    expect((await get("lg-unknown-0000")).status).toBe(404);
  });

  it("answers 404 for a draft form", async () => {
    const publicId = await formWith("logo-draft", { logo: PNG, status: "DRAFT" });
    expect((await get(publicId)).status).toBe(404);
  });

  it("still serves the logo of a closed (archived) form, which the closed page shows", async () => {
    const publicId = await formWith("logo-closed", { logo: PNG, status: "ARCHIVED" });
    expect((await get(publicId)).status).toBe(200);
  });

  it("answers 404 when the form hides its logo", async () => {
    const publicId = await formWith("logo-hidden", { logo: PNG, hideLogo: true });
    expect((await get(publicId)).status).toBe(404);
  });

  it("answers 404 when the workspace has no logo", async () => {
    const publicId = await formWith("logo-none", { logo: null });
    expect((await get(publicId)).status).toBe(404);
  });

  it("serves a PNG with nosniff and no cookie", async () => {
    const publicId = await formWith("logo-png", { logo: PNG });
    const res = await get(publicId);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("a stored file that is not a PNG or JPEG answers 404", async () => {
    const publicId = await formWith("logo-text", { logo: NOT_AN_IMAGE });
    expect((await get(publicId)).status).toBe(404);
  });

  it("never serves another workspace's logo", async () => {
    await formWith("logo-owner", { logo: PNG });
    const publicId = await formWith("logo-other", { logo: null });
    expect((await get(publicId)).status).toBe(404);
  });
});
