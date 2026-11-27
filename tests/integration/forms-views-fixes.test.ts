import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { GET as seenGet } from "@/app/(public)/f/[publicId]/seen/route";
import { POST as saveDraftPost } from "@/app/(public)/f/[publicId]/save-draft/route";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
import { POST as uploadPost } from "@/app/(public)/f/[publicId]/upload/route";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { hashViewAddress } from "@/server/forms/public/hash-view-address";
import { resolveFormByPublicId } from "@/server/forms/public/resolve-form-by-public-id";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { socketIpHeaders } from "./helpers/socket-ip-headers";

let workspaceId: string;
let formId: string;
let publicId: string;
const ipBlock = "100." + (64 + Math.floor(Math.random() * 64)) + "." + Math.floor(Math.random() * 256) + ".";
let ipCounter = 0;
const nextIp = () => ipBlock + ++ipCounter;
const params = (id: string) => ({ params: Promise.resolve({ publicId: id }) });
const viewsOf = async () => (await db.form.findUniqueOrThrow({ where: { id: formId } })).viewsCount;
const bucketKeys: string[] = [];

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  ({ workspaceId } = await createTestWorkspace(db, "views-fixes"));
  publicId = "kl-" + randomBytes(6).toString("hex");
  const form = await db.form.create({
    data: { workspaceId, title: "Kopi Lane Holdings onboarding", slug: "kopi-" + randomBytes(4).toString("hex"), publicId, status: "PUBLISHED" },
  });
  formId = form.id;
});

afterAll(async () => {
  await db.authAttempt.deleteMany({ where: { key: { in: ["form:view:all:" + hashFormToken(publicId), ...bucketKeys] } } });
  await deleteTestWorkspace(db, workspaceId);
});

function seen(id: string, ip: string, headers: Record<string, string> = {}): Promise<Response> {
  bucketKeys.push("form:view:ip:" + hashViewAddress(ip, publicId));
  return seenGet(new Request("http://forms.test/f/" + encodeURIComponent(id) + "/seen", { headers: { ...socketIpHeaders(ip), ...headers } }), params(id));
}

describe("S0: a padded public id is not the form's id", () => {
  const paddings = [" ", "\t", "\n", "\t ", "\xa0"];

  it("refuses every padded spelling on the view pixel, records nothing and writes no rate-limit rows", async () => {
    const ip = nextIp();
    const keys: string[] = [];
    for (const pad of paddings) {
      for (const id of [publicId + pad, pad + publicId]) {
        // The keys the old code would have written for this spelling.
        keys.push(hashViewAddress(ip, id), "form:view:ip:" + hashViewAddress(ip, id), "form:view:all:" + hashFormToken(id));
        const res = await seen(id, ip);
        expect(res.status).toBe(404);
        expect(res.headers.get("set-cookie")).toBeNull();
      }
    }
    expect(await viewsOf()).toBe(0);
    expect(await db.authAttempt.count({ where: { key: { in: keys } } })).toBe(0);
  });

  it("refuses the padded id on the save, upload and submit routes too, and the page lookup", async () => {
    for (const pad of [" ", "\t", "\n"]) {
      const id = publicId + pad;
      expect(await resolveFormByPublicId(id)).toBeNull();
      for (const post of [saveDraftPost, uploadPost, submitPost]) {
        const body = new URLSearchParams([["x", "y"]]).toString();
        const request = new Request("http://forms.test/f/" + encodeURIComponent(id) + "/x", {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded", "content-length": String(Buffer.byteLength(body)), ...socketIpHeaders(nextIp()) },
          body,
        });
        expect((await post(request, params(id))).status).toBe(404);
      }
    }
    expect(await resolveFormByPublicId(publicId)).toMatchObject({ publicId, formId, workspaceId });
  });

  it("counts the canonical id, with a cookie named and scoped by it", async () => {
    const res = await seen(publicId, nextIp());
    expect(res.status).toBe(200);
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("oak_fv_" + publicId + "=1");
    expect(cookie).toContain("Path=/f/" + publicId + ";");
    expect(await viewsOf()).toBe(1);
  });
});

describe("N9: what is not a visit is not counted", () => {
  it("does not count a prefetch or prerender, but still answers the pixel without a cookie", async () => {
    const before = await viewsOf();
    const prefetchHeaders: Record<string, string>[] = [{ "sec-purpose": "prefetch" }, { "sec-purpose": "prefetch;prerender" }, { purpose: "prefetch" }, { "next-router-prefetch": "1" }];
    for (const headers of prefetchHeaders) {
      const res = await seen(publicId, nextIp(), headers);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("image/gif");
      expect(res.headers.get("set-cookie")).toBeNull();
    }
    expect(await viewsOf()).toBe(before);
  });

  it("does not count a cross-site embed or a pixel opened as a page, and counts an image of our own page", async () => {
    const before = await viewsOf();
    const cross = await seen(publicId, nextIp(), { "sec-fetch-site": "cross-site", "sec-fetch-dest": "image" });
    const doc = await seen(publicId, nextIp(), { "sec-fetch-site": "none", "sec-fetch-dest": "document" });
    expect(cross.status).toBe(200);
    expect(doc.status).toBe(200);
    expect(cross.headers.get("set-cookie")).toBeNull();
    expect(await viewsOf()).toBe(before);
    const own = await seen(publicId, nextIp(), { "sec-fetch-site": "same-origin", "sec-fetch-dest": "image" });
    expect(own.headers.get("set-cookie")).toContain("oak_fv_");
    expect(await viewsOf()).toBe(before + 1);
  });

  it("limits views per visitor, and one IPv6 /64 is one visitor", async () => {
    const before = await viewsOf();
    const prefix = "2001:db8:" + randomBytes(2).toString("hex") + ":" + randomBytes(2).toString("hex");
    let counted = 0;
    for (let i = 1; i <= 14; i += 1) {
      const res = await seen(publicId, prefix + ":" + i + "::" + i);
      if (res.headers.get("set-cookie")) counted += 1;
    }
    expect(counted).toBe(10);
    expect(await viewsOf()).toBe(before + 10);
  });
});
