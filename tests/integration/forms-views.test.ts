import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { GET as seenGet } from "@/app/(public)/f/[publicId]/seen/route";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { hashViewAddress } from "@/server/forms/public/hash-view-address";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { socketIpHeaders } from "./helpers/socket-ip-headers";

const workspaces: string[] = [];
const publicIds: string[] = [];
const seenKeys: string[] = [];
const ipBlock = "100." + (64 + Math.floor(Math.random() * 64)) + "." + Math.floor(Math.random() * 256) + ".";
let ipCounter = 0;
const nextIp = () => ipBlock + ++ipCounter;

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  const keys = [...publicIds.map((publicId) => "form:view:all:" + hashFormToken(publicId)), ...seenKeys];
  await db.authAttempt.deleteMany({ where: { key: { in: keys } } });
});

async function makeForm(label: string, status: "PUBLISHED" | "DRAFT" = "PUBLISHED") {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const publicId = "kl-" + randomBytes(6).toString("hex");
  publicIds.push(publicId);
  const form = await db.form.create({
    data: { workspaceId, title: "Kopi Lane Holdings onboarding", slug: "kopi-" + randomBytes(4).toString("hex"), publicId, status },
  });
  return { form, publicId };
}

function seen(publicId: string, ip: string, cookie?: string): Promise<Response> {
  seenKeys.push("form:view:ip:" + hashViewAddress(ip, publicId));
  const headers: Record<string, string> = { ...socketIpHeaders(ip) };
  if (cookie) headers.cookie = cookie;
  return seenGet(new Request("http://forms.test/f/" + publicId + "/seen", { headers }), { params: Promise.resolve({ publicId }) });
}

const viewsOf = async (id: string) => (await db.form.findUniqueOrThrow({ where: { id } })).viewsCount;

describe("form link views", () => {
  it("counts the first open, sets a session cookie, and does not count a reload that carries it", async () => {
    const { form, publicId } = await makeForm("views-count");
    const before = form.updatedAt;
    const first = await seen(publicId, nextIp());
    expect(first.status).toBe(200);
    expect(first.headers.get("content-type")).toBe("image/gif");
    const cookie = first.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("oak_fv_" + publicId);
    expect(cookie).not.toMatch(/Max-Age|Expires/i);
    expect(await viewsOf(form.id)).toBe(1);
    await seen(publicId, nextIp(), cookie.split(";")[0]);
    expect(await viewsOf(form.id)).toBe(1);
    // A view never makes the form look edited.
    expect((await db.form.findUniqueOrThrow({ where: { id: form.id } })).updatedAt.getTime()).toBe(before.getTime());
  });

  it("stops one address that drops its cookie every time, and stores a hash and never the address", async () => {
    const { form, publicId } = await makeForm("views-rate");
    const ip = nextIp();
    for (let i = 0; i < 14; i += 1) await seen(publicId, ip);
    expect(await viewsOf(form.id)).toBe(10);
    const keys = (await db.authAttempt.findMany({ where: { key: { contains: hashViewAddress(ip, publicId) } } })).map((row) => row.key);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.every((key) => !key.includes(ip))).toBe(true);
  });

  it("counts nothing for an unknown id or a form that is not published", async () => {
    expect((await seen("no-such-form-1", nextIp())).status).toBe(404);
    const { form, publicId } = await makeForm("views-draft", "DRAFT");
    const res = await seen(publicId, nextIp());
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(await viewsOf(form.id)).toBe(0);
  });

  it("refuses a server action call", async () => {
    const { publicId } = await makeForm("views-action");
    const res = await seenGet(new Request("http://forms.test/f/" + publicId + "/seen", { headers: { "next-action": "x", ...socketIpHeaders(nextIp()) } }), { params: Promise.resolve({ publicId }) });
    expect(res.status).toBe(403);
  });
});
