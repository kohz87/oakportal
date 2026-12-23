import "./load-test-env";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { encryptIdNumber } from "@/lib/crypto/id-number/encrypt-id-number";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { chromePath } from "@/lib/pdf/chrome-path";
import { readStoredFile } from "@/lib/storage/read-file";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { renameGeneratedDocument } from "@/server/generation/rename-generated-document";
import { SEND_RIGHTS } from "@/server/generation/signing/send-rights";
import { sendBatchCompany } from "@/server/generation/signing/send-batch-company";
import { loadCompanyPeople } from "@/server/generation/sources/load-company-people";
import { createTemplate } from "@/server/templates/create-template";
import { textsOfPdf } from "../helpers/texts-of-pdf";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRecordContact } from "./helpers/make-record-contact";
import { makeRole } from "./helpers/make-role";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

const EMAIL = "zz.hidden@example.com";
const OTHER_EMAIL = "zz.somebody.else@example.com";

// What the page cannot show the person who sends (docs/INVARIANTS.md): a contact's detail, the letterhead, an ID number behind its mask. A change of any of them stops the
// company too, and the PDF is read back to see what really went.
describe.skipIf(!existsSync(chromePath()))("a batch sent for signing: what the page does not show", () => {
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  let run = 0;
  const workspaces: string[] = [];
  const key = () => "zz-unseen-key-" + ++run;
  const { make, input, envelopes } = signingBatchDriver(() => ctx, () => t.ws.id);

  beforeAll(() => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("send-signing-unseen");
    workspaces.push(t.ws.id);
    ctx = t.sender;
  }, 60_000);
  afterAll(async () => {
    delete process.env.OAK_SOFFICE;
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });

  const template = async (...lines: string[]) => {
    const directors = (t.papers.contentJson as { content: TiptapNode[] }).content.at(-1)!;
    const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
    const [first, ...each] = lines;
    const content = [line(first!), { ...directors, content: [...each.map(line), ...directors.content!] }];
    return (await createTemplate(t.maker, { name: "ZZ UX TEST Unseen", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content } })).value;
  };
  // What a PDF says, without its spaces.
  const printed = async (id: string) => {
    const { pdfFileId } = await db.generatedDocument.findUniqueOrThrow({ where: { id } });
    const { bytes } = await readStoredFile(t.full, pdfFileId!);
    return (await textsOfPdf(bytes)).texts.map((one) => (one as unknown as { text: string }).text).join("").replace(/\s/g, "");
  };
  const stored = async (id: string) => {
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id } });
    return { doc, live: { doc: doc.contentJson, state: doc.liveState } as unknown as LiveDocument };
  };
  const setContactEmail = async (id: string, value: string) => {
    const { doc, live } = await stored(id);
    const field = { ...live.state.fields["contact.email"]!, value, source: "person" as const, sourceNote: null };
    await saveLiveDocument(t.full, { documentId: id, revision: doc.revision, contentJson: live.doc, liveState: { ...live.state, fields: { ...live.state.fields, "contact.email": field } } });
  };
  // Somebody who may send, and may not read contacts, and a document that prints a contact's email.
  const withoutContacts = async () => {
    const contact = await makeRecordContact(t.ws.id, { name: "ZZ Hidden", email: EMAIL });
    await db.companyContact.create({ data: { workspaceId: t.ws.id, companyId: t.companies[0]!.id, contactId: contact.id, relationship: "Primary", isPrimary: true } });
    const role = await makeRole(t.ws.id, SEND_RIGHTS.map(([module, action]): [string, PermissionAction] => [module, action.toUpperCase() as PermissionAction]));
    const user = await makeUser({ name: "ZZ UX TEST No contacts" });
    await makeMembership(user.id, t.ws.id, role.id);
    ctx = personCtx(user.id, t.ws.id, role.id);
    const made = await make([await template("Write to {{contact.email}}.")], [t.companies[0]!], key());
    const args = input(made, 0, t.companies, { signers: made.plans[0]!.signers.map((one, at) => ({ key: one.key, email: "zz" + at + "@example.com" })) });
    return { made, args, id: made.drafts[0]!.id, contact };
  };

  it("a contact's detail this person may not see goes along as it was made, and a colleague's change of it is shown first", async () => {
    const same = await withoutContacts();
    expect((await sendBatchCompany(ctx, same.args)).status).toBe("sent");
    expect(await printed(same.id)).toContain(EMAIL);

    const { args, id } = await withoutContacts();
    await setContactEmail(id, OTHER_EMAIL);
    const stopped = await sendBatchCompany(ctx, args);
    expect(stopped).toMatchObject({ status: "changed", changed: [{ id }] });
    expect(stopped.changed[0]!.what.length).toBeGreaterThan(0);
    expect(JSON.stringify(stopped)).not.toMatch(/somebody\.else|zz\.hidden/);
    expect(await envelopes()).toHaveLength(1);
    expect((await sendBatchCompany(ctx, { ...args, seal: stopped.now!.seal })).status).toBe("sent");
    expect(await printed(id)).toContain(OTHER_EMAIL);
  }, 180_000);

  it("another contact's detail read into the draft later is shown first too, each time, though it still comes from the contacts", async () => {
    const { args, id } = await withoutContacts();
    // As the values of a record are read again: the detail is the contact's as before.
    const reread = async (value: string) => {
      const { live } = await stored(id);
      const fields = { ...live.state.fields, "contact.email": { ...live.state.fields["contact.email"]!, value } };
      await db.generatedDocument.update({ where: { id }, data: { liveState: { ...live.state, fields } as never, revision: { increment: 1 } } });
    };
    let seal = args.seal;
    for (const value of [OTHER_EMAIL, "zz.third@example.com"]) {
      await reread(value);
      const stopped = await sendBatchCompany(ctx, { ...args, seal });
      expect(stopped).toMatchObject({ status: "changed", changed: [{ id, what: ["a contact detail you can't see"] }] });
      expect(JSON.stringify(stopped)).not.toContain(value);
      seal = stopped.now!.seal;
    }
    expect((await sendBatchCompany(ctx, { ...args, seal })).status).toBe("sent");
  }, 180_000);

  it("only the server says what is hidden: a seal that calls anything else hidden is not taken, from anybody", async () => {
    const hide = (args: Awaited<ReturnType<typeof withoutContacts>>["args"], which: (part: string) => boolean) => {
      const parts = (seal: Record<string, { label: string; mark: string | null }>) => Object.fromEntries(Object.entries(seal).map(([part, one]) => [part, which(part) ? { ...one, mark: null } : one]));
      return { ...args, seal: { signers: parts(args.seal.signers), documents: Object.fromEntries(Object.entries(args.seal.documents).map(([id, seal]) => [id, parts(seal)])) } };
    };
    const { args, id } = await withoutContacts();
    const { doc } = await stored(id);
    await saveLiveDocument(t.full, { documentId: id, revision: doc.revision, liveState: doc.liveState, contentJson: JSON.parse(JSON.stringify(doc.contentJson).replace("Write to", "Never write to")) as unknown });
    expect(await sendBatchCompany(ctx, hide(args, () => true))).toMatchObject({ status: "changed", changed: [{ what: expect.arrayContaining(["the wording", "its name"]) }] });
    // Who may read contacts has nothing hidden, and the same words typed on a page are words.
    ctx = t.sender;
    const made = await make([await template("Write to {{contact.email}}.")], [t.companies[0]!], key());
    const own = input(made, 0, t.companies);
    expect(await sendBatchCompany(ctx, hide(own, (part) => part === "value contact.email"))).toMatchObject({ status: "changed", changed: [{ id: made.drafts[0]!.id }] });
    expect(JSON.stringify(made.plans[0]!.seal)).not.toContain('"mark":null');
    expect((await envelopes()).filter(({ status }) => status !== "DRAFT")).toEqual([]);
  }, 180_000);

  const letterhead = (footerHtml: string, isEnabled = true) =>
    db.workspaceLetterhead.upsert({ where: { workspaceId: t.ws.id }, create: { workspaceId: t.ws.id, headerHtml: "<p>ZZ Head</p>", footerHtml, pageMargins: { top: 25, right: 20, bottom: 25, left: 20 }, isEnabled }, update: { footerHtml, isEnabled } });

  it.each([
    ["its text", () => letterhead("<p>Pay to account 111</p>"), () => letterhead("<p>Pay to account 999</p>")],
    ["switched on", () => letterhead("<p>Pay to account 999</p>", false), () => letterhead("<p>Pay to account 999</p>")],
    ["its margins", () => letterhead("<p>Pay to account 999</p>"), () => db.workspaceLetterhead.update({ where: { workspaceId: t.ws.id }, data: { pageMargins: { top: 60, right: 20, bottom: 25, left: 20 } } })],
  ] as const)("a letterhead that changed after the page was read is shown first: %s", async (_what, before, after) => {
    await before();
    const made = await make([t.papers], [t.companies[0]!], key(), {}, after);
    const args = input(made, 0, t.companies);
    const stopped = await sendBatchCompany(ctx, args);
    expect(stopped).toMatchObject({ status: "changed", changed: [{ id: made.drafts[0]!.id, what: ["the letterhead"] }] });
    expect(await envelopes()).toEqual([]);
    expect((await sendBatchCompany(ctx, { ...args, seal: stopped.now!.seal })).status).toBe("sent");
    expect(await printed(made.drafts[0]!.id)).toContain("account999");
  }, 180_000);

  it("a letterhead that changed after the PDF was made changes nothing: the one that was sealed is on it", async () => {
    await letterhead("<p>Pay to account 111</p>");
    const made = await make([t.papers, t.letter], [t.companies[0]!], key());
    await letterhead("<p>Pay to account 999</p>");
    expect((await sendBatchCompany(ctx, input(made, 0, t.companies))).status).toBe("sent");
    for (const { id } of made.drafts) expect(await printed(id)).toContain("account111");
    // Printed anew by a colleague's save, it has the other one, which is not what the page saw.
    const again = await make([t.minutes], [t.companies[0]!], key());
    await letterhead("<p>Pay to account 555</p>");
    const { doc } = await stored(again.drafts[0]!.id);
    await saveLiveDocument(t.full, { documentId: doc.id, revision: doc.revision, liveState: doc.liveState, contentJson: doc.contentJson });
    expect(await sendBatchCompany(ctx, input(again, 0, t.companies))).toMatchObject({ status: "changed", changed: [{ what: ["the letterhead"] }] });
  }, 180_000);

  // The same mask, another number: made up, as every number here.
  const setNumber = (number: string) => db.companyOfficer.updateMany({ where: { workspaceId: t.ws.id, companyId: t.companies[0]!.id, name: "ZZ Tan Siti" }, data: { idNumberEncrypted: encryptIdNumber(number), idNumberHash: hashIdNumber(number), idNumberPrefix: number.slice(0, 1), idNumberLast4: number.slice(-4) } });
  const NUMBERS = ["S1234567D", "S9994567D"] as const;

  it("an ID number that changed behind the same mask is shown first, and nothing of it reaches the browser", async () => {
    await setNumber(NUMBERS[0]);
    const made = await make([await template("ZZ", "I, {{director.name}}, {{director.identificationNumber}}")], [t.companies[0]!], key(), {}, () => setNumber(NUMBERS[1]));
    const { id } = made.drafts[0]!;
    const args = input(made, 0, t.companies);
    const stopped = await sendBatchCompany(ctx, args);
    expect(stopped).toMatchObject({ status: "changed", changed: [{ id, what: [expect.stringContaining("ID number")] }] });
    const told = JSON.stringify([made.plans, made.opened, stopped]);
    for (const number of NUMBERS) for (const secret of [number, number.slice(1, -1), hashIdNumber(number)]) expect(told).not.toContain(secret);
    expect(await envelopes()).toEqual([]);
    expect((await sendBatchCompany(ctx, { ...args, seal: stopped.now!.seal })).status).toBe("sent");
    expect(await printed(id)).toContain(NUMBERS[1]);

    // Changed only after the PDF was made, what goes is what the page saw.
    const later = await make([await template("ZZ", "{{director.identificationNumber}}")], [t.companies[0]!], key());
    await setNumber(NUMBERS[0]);
    expect((await sendBatchCompany(ctx, input(later, 0, t.companies))).status).toBe("sent");
    expect(await printed(later.drafts[0]!.id)).toContain(NUMBERS[1]);
  }, 180_000);

  it("the same in a Word document", async () => {
    process.env.OAK_SOFFICE = "zz-no-soffice";
    await setNumber(NUMBERS[0]);
    const director = (await loadCompanyPeople(t.full, t.companies[0]!.id)).people.find(({ name }) => name === "ZZ Tan Siti")!;
    const word = await t.wordOf(["selectedDirector.name", "selectedDirector.identificationNumber"], "ZZ UX TEST Word number");
    for (const changes of [false, true]) {
      await setNumber(NUMBERS[0]);
      const made = await make([t.papers, word], [t.companies[0]!], key(), {}, async () => void (changes && (await setNumber(NUMBERS[1]))), { selectedDirector: [director.key] });
      const id = made.drafts[1]!.id;
      const { pdfFileId } = await db.generatedDocument.findUniqueOrThrow({ where: { id: made.drafts[0]!.id } });
      await db.generatedDocument.update({ where: { id }, data: { pdfFileId } });
      const result = await sendBatchCompany(ctx, input(made, 0, t.companies, { onlyToRead: [id] }));
      if (changes) expect(result).toMatchObject({ status: "changed", changed: [{ id }] });
      else expect(result.status).toBe("sent");
    }
  }, 180_000);

  it("an envelope left by an earlier press has the name the documents have now, in its title and its subject", async () => {
    const made = await make([t.papers, t.letter], [t.companies[0]!], key());
    const args = input(made, 0, t.companies);
    const { envelopeId } = await sendBatchCompany(ctx, { ...args, send: false });
    const first = (await envelopes())[0]!;
    for (const title of ["ZZ Sale of the whole company", "ZZ Closing of the company"]) {
      await renameGeneratedDocument(t.full, { documentId: made.drafts[0]!.id, title }).catch(async () => db.generatedDocument.update({ where: { id: made.drafts[0]!.id }, data: { title } }));
      const { now, status } = await sendBatchCompany(ctx, args);
      expect(status).toBe("changed");
      args.seal = now!.seal as typeof args.seal;
      // Once more without sending, and then for good.
      const last = title.startsWith("ZZ Closing");
      expect(await sendBatchCompany(ctx, { ...args, send: last })).toMatchObject({ status: last ? "sent" : "draft", envelopeId });
      const [envelope] = await envelopes();
      expect(envelope!.title).toBe(title + " and 1 more");
      expect(envelope!.emailSubject).toContain(title);
      expect(envelope!.emailSubject).not.toBe(first.emailSubject);
      expect(envelope!.documents[0]!.fileName).toBe(title + ".pdf");
    }
  }, 180_000);

  it("after a change the browser gets of each signer only what the page shows", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    await renameGeneratedDocument(t.full, { documentId: made.drafts[0]!.id, title: "ZZ Another name" });
    const { now } = await sendBatchCompany(ctx, input(made, 0, t.companies));
    expect(now!.signers.length).toBeGreaterThan(0);
    for (const one of now!.signers) expect(Object.keys(one).sort()).toEqual(["documentIds", "email", "key", "name", "role"]);
  }, 120_000);
});
