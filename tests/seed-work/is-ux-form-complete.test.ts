// isUxFormComplete and clearUxForm with a fake client and a fake storage: a form that is half built, or whose upload file is
// gone, is not whole and is emptied again; a whole form is left alone.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "../../src/generated/prisma/client";
import { clearUxForm } from "../../prisma/seed-data/forms/clear-ux-form";
import { isUxFormComplete } from "../../prisma/seed-data/forms/is-ux-form-complete";
import type { UxForm } from "../../prisma/seed-data/forms/ux/ux-form-types";

const present = new Set<string>();
const removed: string[] = [];
vi.mock("../../src/lib/storage/get-storage-provider", () => ({
  getStorageProvider: () => ({
    exists: async (key: string) => present.has(key),
    remove: async (key: string) => {
      removed.push(key);
    },
  }),
}));

const DEF = {
  title: "ZZ UX TEST Fake",
  fields: [{ key: "a", type: "SHORT_TEXT" }, { key: "b", type: "SHORT_TEXT" }],
  responses: [
    { name: "One", answers: {}, upload: { fieldKey: "a", name: "x.png" } },
    { name: "Two", answers: {} },
  ],
} as unknown as UxForm;

interface Fake {
  status: string;
  keys: string[];
  submissions: number;
  uploads: { file: { storageKey: string } }[];
}

function fakeDb(fake: Fake): PrismaClient {
  return {
    form: { findUnique: async () => ({ status: fake.status }) },
    formField: { findMany: async () => fake.keys.map((key) => ({ key })) },
    formSubmission: { count: async () => fake.submissions },
    formUpload: { findMany: async () => fake.uploads },
  } as unknown as PrismaClient;
}

const WHOLE: Fake = { status: "PUBLISHED", keys: ["a", "b"], submissions: 2, uploads: [{ file: { storageKey: "k1" } }] };

describe("isUxFormComplete", () => {
  beforeEach(() => {
    present.clear();
    present.add("k1");
  });

  it("accepts a published form with its questions, responses and upload file", async () => {
    expect(await isUxFormComplete(fakeDb(WHOLE), "f1", DEF)).toBe(true);
  });

  it.each([
    ["a form still in draft", { ...WHOLE, status: "DRAFT" }],
    ["a form with a question missing", { ...WHOLE, keys: ["a"] }],
    ["a form with a response missing", { ...WHOLE, submissions: 1 }],
    ["a form with the upload row missing", { ...WHOLE, uploads: [] }],
  ])("does not accept %s", async (_label, fake) => {
    expect(await isUxFormComplete(fakeDb(fake), "f1", DEF)).toBe(false);
  });

  it("still accepts a form that has extra responses, extra uploads or extra questions added by other people", async () => {
    present.add("k2");
    const extra = { ...WHOLE, keys: ["a", "b", "c"], submissions: 9, uploads: [{ file: { storageKey: "k1" } }, { file: { storageKey: "k2" } }] };
    expect(await isUxFormComplete(fakeDb(extra), "f1", DEF)).toBe(true);
  });

  it("does not accept a form whose upload file is gone from storage", async () => {
    present.clear();
    expect(await isUxFormComplete(fakeDb(WHOLE), "f1", DEF)).toBe(false);
  });
});

describe("clearUxForm", () => {
  it("removes the uploads, their stored files, the responses and the questions, and zeroes the count", async () => {
    removed.length = 0;
    const calls: string[] = [];
    const db = {
      formUpload: {
        findMany: async () => [{ fileId: "s1", file: { storageKey: "k1" } }],
        deleteMany: async () => calls.push("uploads"),
      },
      storedFile: { deleteMany: async () => calls.push("files") },
      formSubmission: { deleteMany: async () => calls.push("submissions") },
      formField: { deleteMany: async () => calls.push("fields") },
      form: { update: async () => calls.push("count") },
    } as unknown as PrismaClient;
    await clearUxForm(db, "f1");
    expect(calls).toEqual(["uploads", "files", "submissions", "fields", "count"]);
    expect(removed).toEqual(["k1"]);
  });
});
