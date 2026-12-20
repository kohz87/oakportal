import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { checkNricFin } from "@/lib/crypto/id-number/check-nric-fin";
import { idStamp } from "@/server/forms/repeat/id-stamp";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { ips, workspaces, type Row } from "./helpers/paged-form-shared";
import { draftOf } from "./helpers/paged-form-draft-of";
import { makeForm } from "./helpers/paged-form-make";
import { page } from "./helpers/paged-form-page";
import { post } from "./helpers/paged-form-post";

// A property test of the entry shifting: random sequences of Add, Remove(i) and Save, each posted from a page that is either current or
// an older snapshot (another tab changed the draft since). Whatever happens, a person's decrypted ID number is never attached to a
// different person (it may be dropped and asked again). People are told apart by their unique names; each ID is typed for one person.
let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-idprop-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  for (const ip of ips) await db.authAttempt.deleteMany({ where: { OR: [{ key: { startsWith: "form:step:ip:" + ip } }, { key: { startsWith: "form:ip:" + ip } }] } });
  await rm(storageDir, { recursive: true, force: true });
});

// A small seeded generator, so a failing sequence can be replayed from its seed.
function generator(seed: number) {
  let state = seed >>> 0;
  return (below: number) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * below);
  };
}

const NRIC_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function validId(n: number): string {
  const digits = String(n).padStart(7, "0");
  for (const letter of NRIC_LETTERS) if (checkNricFin("S" + digits + letter) !== null) return "S" + digits + letter;
  throw new Error("no valid check letter");
}

interface View { names: string[]; stamp: string }

describe("entry shifting keeps every saved ID number with its person", () => {
  it("holds for random sequences of Add, Remove, Save and out-of-date posts", async () => {
    const rows: Row[] = [{ key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start", label: "Directors" }, { key: "dn" }, { key: "nric" }, { key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" }];
    const made = await makeForm("id-shift-property", rows);
    const section = readRepeatSections(await db.formField.findMany({ where: { formId: made.formId }, orderBy: { position: "asc" } }))[0]!;
    let serial = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const roll = generator(seed);
      const owner = new Map<string, string>();
      const idOf = new Map<string, string>();
      const trail: string[] = [];
      const fresh = (): string => { serial += 1; return "P" + serial; };
      const give = (name: string): string => { if (!idOf.has(name)) { const id = validId(serial * 7 + idOf.size + 1000 * seed % 9000 + 1); idOf.set(name, id); owner.set(id, name); } return idOf.get(name)!; };
      const body = (d: FormData, token: string | null, view: View, typed: (string | null)[]) => {
        page(d, "", ["dn", "nric"], token);
        d.set("repeat:dirs", String(view.names.length));
        view.names.forEach((name, i) => { d.set("answer:dn#" + i, name); d.set("answer:nric#" + i, typed[i] ?? ""); });
        d.set("idstamp:dirs", view.stamp);
      };
      const load = async (token: string): Promise<View> => {
        const answers = (await draftOf(token)).answers as Record<string, unknown>;
        return { names: ((answers.dn as string[] | undefined) ?? []).map((name) => name), stamp: idStamp(section, answers) };
      };
      // The first save names two or three people and types their IDs.
      const first: View = { names: [fresh(), fresh(), ...(roll(2) ? [fresh()] : [])], stamp: "" };
      const one = await post("step", made.publicId, (d) => body(d, null, first, first.names.map(give)));
      const token = one.searchParams.get("draft")!;
      trail.push("save " + first.names.join(","));
      let view = await load(token);
      for (let step = 0; step < 10; step++) {
        if (roll(2) === 0) view = await load(token);
        const action = roll(3);
        if (action === 0 && view.names.length < 6) {
          trail.push("add (page shows " + view.names.join(",") + ")");
          await post("entries", made.publicId, (d) => { body(d, token, view, []); d.set("entry", "add:dirs"); });
        } else if (action === 1 && view.names.length > 1) {
          const index = roll(view.names.length);
          trail.push("remove " + index + " (page shows " + view.names.join(",") + ")");
          await post("entries", made.publicId, (d) => { body(d, token, view, []); d.set("entry", "remove:dirs:" + index); });
        } else {
          const names = view.names.map((name) => name || fresh());
          const typed = names.map((name) => (roll(2) ? give(name) : null));
          trail.push("save " + names.join(",") + " typed " + typed.map((id) => (id ? "y" : "n")).join(""));
          await post("step", made.publicId, (d) => body(d, token, { names, stamp: view.stamp }, typed));
        }
        const answers = (await draftOf(token)).answers as { dn?: string[]; nric?: ({ encrypted?: string } | string)[] };
        (answers.nric ?? []).forEach((slot, i) => {
          if (typeof slot === "string" || !slot || !slot.encrypted) return;
          const id = decryptText(slot.encrypted);
          expect(owner.get(id), "seed " + seed + ": " + trail.join(" | ") + " -> slot " + i + " holds " + id + " but the person there is " + answers.dn?.[i]).toBe(answers.dn?.[i]);
        });
      }
    }
  }, 300000);
});
