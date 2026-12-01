import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { searchPalette } from "@/server/shell/search-palette";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const made: string[] = [];

async function seed(label: string, grants: Parameters<typeof makeVaultUser>[1]) {
  const user = await makeVaultUser(label, grants);
  made.push(user.workspaceId);
  const file = await db.storedFile.create({
    data: { workspaceId: user.workspaceId, storageKey: "test/" + randomBytes(6).toString("hex"), name: "x.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: randomBytes(32).toString("hex") },
  });
  const base = { workspaceId: user.workspaceId, fileId: file.id, documentType: "Other", originalFileName: "x.pdf" };
  await db.document.create({ data: { ...base, fileName: "Zephyr bizfile extract.pdf", category: "CORPORATE_SECRETARIAL", companyId: user.company.id } });
  await db.document.create({ data: { ...base, fileName: "Zephyr old version.pdf", isLatest: false } });
  await db.document.create({ data: { ...base, fileName: "Zephyr deleted.pdf", deletedAt: new Date() } });
  await db.document.create({ data: { ...base, fileName: "S1234567D NOA.pdf", category: "CORPORATE_SECRETARIAL" } });
  await db.generatedDocument.create({ data: { workspaceId: user.workspaceId, title: "Zephyr letter for S1234567D", content: "<p>x</p>", status: "DRAFT", createdById: user.userId } });
  await db.form.create({ data: { workspaceId: user.workspaceId, title: "Zephyr form S1234567D", slug: "zephyr-id-" + randomBytes(3).toString("hex"), publicId: "zi-" + randomBytes(6).toString("hex"), status: "DRAFT" } });
  await db.generatedDocument.create({
    data: { workspaceId: user.workspaceId, title: "Zephyr AGM list", content: "<p>x</p>", status: "DRAFT", createdById: user.userId, companyId: user.company.id },
  });
  await db.generatedDocument.create({
    data: { workspaceId: user.workspaceId, title: "Zephyr archived", content: "<p>x</p>", status: "ARCHIVED", createdById: user.userId },
  });
  await db.form.create({
    data: { workspaceId: user.workspaceId, title: "Zephyr onboarding", slug: "zephyr-" + randomBytes(3).toString("hex"), publicId: "zp-" + randomBytes(6).toString("hex"), status: "PUBLISHED", submissionsCount: 3 },
  });
  return user;
}

afterAll(async () => {
  for (const id of made) await deleteTestWorkspace(db, id);
});

describe("searchPalette", () => {
  it("finds generated documents, vault files and forms with a second line, and leaves out old, deleted and archived ones", async () => {
    const user = await seed("palette-docs", [["vault", "READ"], ["generation", "READ"], ["forms", "READ"], ["companies", "READ"]]);
    const found = await searchPalette(user.ctx, "zephyr");
    const byKind = (prefix: string) => found.filter((item) => item.id.startsWith(prefix));
    expect(byKind("vault-").map((item) => item.label)).toEqual(["Zephyr bizfile extract.pdf"]);
    expect(byKind("vault-")[0]).toMatchObject({ hint: "Vault file", detail: "Kopi Lane Holdings Pte. Ltd. · Corporate secretarial" });
    expect(byKind("generated-").map((item) => item.label).sort()).toEqual(["Zephyr AGM list", "Zephyr letter for S••••567D"]);
    expect(byKind("generated-")[0]).toMatchObject({ hint: "Document", detail: "Kopi Lane Holdings Pte. Ltd. · Draft", href: expect.stringContaining("/documents/generated/") });
    expect(byKind("form-").map((item) => item.label).sort()).toEqual(["Zephyr form S••••567D", "Zephyr onboarding"]);
    expect(byKind("form-").find((item) => item.label === "Zephyr onboarding")).toMatchObject({ hint: "Form", detail: expect.stringMatching(/^Published · 3 responses · created \d{1,2} [A-Z][a-z]{2} \d{4}$/) });
    expect(JSON.stringify(found)).not.toContain("S1234567D");
  });

  it("leaves out a kind the person may not read, and searches only companies when asked", async () => {
    const user = await seed("palette-perms", [["vault", "READ"], ["companies", "READ"]]);
    const found = await searchPalette(user.ctx, "zephyr");
    expect(found.map((item) => item.id.split("-")[0])).toEqual(["vault"]);
    const companies = await searchPalette(user.ctx, "kopi", "companies");
    expect(companies.every((item) => item.id.startsWith("company-"))).toBe(true);
    expect(companies[0]?.detail).toBe("UEN 201812345K");
    expect(await searchPalette(user.ctx, "zephyr", "companies")).toEqual([]);
  });

  it("tells two people with the same name apart by email", async () => {
    const user = await seed("palette-contacts", [["contacts", "READ"]]);
    for (const email of ["mei.one@example.test", "mei.two@example.test"]) {
      const contact = await db.contact.create({ data: { workspaceId: user.workspaceId, fullName: "Mei Ling Tan", contactType: "INDIVIDUAL" } });
      await db.contactDetail.create({ data: { workspaceId: user.workspaceId, contactId: contact.id, detailType: "EMAIL", value: email } });
    }
    const found = await searchPalette(user.ctx, "mei ling");
    expect(found.map((item) => item.detail).sort()).toEqual(["mei.one@example.test", "mei.two@example.test"]);
  });

  it("does not let an ID number find anything, and shows a name that holds one masked", async () => {
    const user = await seed("palette-nric", [["vault", "READ"], ["generation", "READ"], ["forms", "READ"], ["contacts", "READ"], ["companies", "READ"]]);
    expect(await searchPalette(user.ctx, "S1234567D")).toEqual([]);
    expect(await searchPalette(user.ctx, "s1234567d")).toEqual([]);
    const noa = await searchPalette(user.ctx, "NOA");
    expect(noa.map((item) => item.label)).toEqual(["S••••567D NOA.pdf"]);
    expect(JSON.stringify(noa)).not.toContain("S1234567D");
  });
});
