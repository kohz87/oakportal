import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { orderSignerFields } from "@/app/(public)/s/[token]/_lib/order-signer-fields";
import { fieldProblemText } from "@/app/(public)/s/[token]/_lib/field-problem-text";
import { POST as signRoute } from "@/app/(public)/s/[token]/sign/route";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { loadSigningSession } from "@/server/esigning/public/load-signing-session";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { SIGNING_GRANTS } from "./helpers/signing-constants";
import { postSigningForm } from "./helpers/post-signing-form";
import { tokenFromLink } from "./helpers/token-from-link";
import { appliedBoxes } from "./helpers/applied-boxes";
import { sessionVersionOf } from "./helpers/session-version-of";

// A small real PNG with visible ink, so the signature passes the blank check.
const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAUCAYAAADRA14pAAAAKklEQVR4nO3PAQ0AAAzCMPyb/nVA2mQClgAMuJEMGzbcnWHDhrszDFDlAd9M8hwFonkOAAAAAElFTkSuQmCC";
const ip = "203.0.113.7";
const userAgent = "vitest";
const WORD_500 = "word ".repeat(99) + "words";
const WORD_501 = "word ".repeat(99) + "wordss";

type Staff = Awaited<ReturnType<typeof makeVaultUser>>;
const staffs: Staff[] = [];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
});
afterAll(async () => {
  for (const staff of staffs) await deleteTestWorkspace(db, staff.workspaceId);
  delete process.env.APP_PUBLIC_URL;
});

// One sent envelope: a 2-page PDF, one made-up signer with no access code, and the fields the cases need.
type Extra = { type: "TEXT" | "NAME" | "CHECKBOX"; label: string; page: number; x: number; y: number; width: number; height: number };

// `only` replaces the usual answer fields with the ones given; the signature stays.
async function setUp(label: string, only?: Extra[], signer = "Mei Ling Tan") {
  const staff = await makeVaultUser(label, SIGNING_GRANTS);
  staffs.push(staff);
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer", companyId: staff.company.id });
  const added = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes: await makePdfBytes(["Page one", "Page two"]) } },
    visibility: "EVERYONE",
  });
  const doc = added.envelopeDocumentId;
  const { recipients } = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: "SEQUENTIAL",
    recipients: [{ name: signer, email: "mei.ling@kopi.example", type: "SIGNER", requiresAccessCode: false, documentIds: [doc] }],
  });
  const recipientId = recipients[0]!.id;
  const at = { envelopeDocumentId: doc, recipientId };
  await setEnvelopeFields(staff.ctx, {
    envelopeId,
    fields: [
      { ...at, type: "SIGNATURE", page: 1, x: 0.1, y: 0.8, width: 0.3, height: 0.08 },
      ...(only ? only.map((f) => ({ ...at, required: true, ...f })) : [
      { ...at, type: "TEXT", label: "Job title", required: true, page: 1, x: 0.1, y: 0.2, width: 0.6, height: 0.1 },
      { ...at, type: "TEXT", required: false, page: 2, x: 0.1, y: 0.1, width: 0.3, height: 0.05 },
      { ...at, type: "CHECKBOX", label: "I agree", required: true, page: 2, x: 0.1, y: 0.6, width: 0.03, height: 0.03 },
      { ...at, type: "CHECKBOX", label: "Optional", required: false, page: 2, x: 0.1, y: 0.7, width: 0.03, height: 0.03 },
      { ...at, type: "TEXT", label: "Company", required: false, page: 2, x: 0.72, y: 0.3, width: 0.19, height: 0.03 },
      ]),
    ],
  });
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId,
    deliveryMethod: "SHARE_LINK",
    expiresAt: null,
    remindersEnabled: false,
    notifySignersOnCompletion: true,
    copyCcOnCompletion: true,
    attachCertificate: true,
    saveToSharePoint: false,
  });
  const sent = await sendEnvelope(staff.ctx, { envelopeId });
  const token = tokenFromLink(sent.links[0]!.url);
  const link = await resolveSigningToken(token);
  if (!link) throw new Error("The link did not resolve");
  const ctx = publicSigningCtx(link.workspaceId, "Mei Ling Tan", link.recipientId);
  await recordConsent(ctx, { recipientId: link.recipientId, sessionVersion: await sessionVersionOf(link.recipientId), envelopeId: link.envelopeId, ip, userAgent, now: new Date() });
  const defs = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId } });
  const byLabel = (label: string) => defs.find((d) => d.label === label)?.id ?? "";
  const unlabelled = defs.find((d) => d.type === "TEXT" && d.label === null)?.id ?? "";
  return {
    byLabel,
    ctx,
    staff,
    envelopeId,
    recipientId: link.recipientId,
    token,
    job: byLabel("Job title"),
    agree: byLabel("I agree"),
    optional: byLabel("Optional"),
    company: byLabel("Company"),
    unlabelled,
  };
}

type SetUp = Awaited<ReturnType<typeof setUp>>;

// The signature box is applied in every post, so each test is refused only for what it is about.
async function sign(s: SetUp, form: Record<string, string>): Promise<Response> {
  return postSigningForm(signRoute, s.token, "/sign", { signature: PNG_DATA_URL, ...(await appliedBoxes(s.recipientId, "field-")), ...form });
}

async function statusOf(s: SetUp): Promise<string> {
  return (await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: s.recipientId } })).status;
}

describe("signing answers that do not fit, and required boxes", () => {
  it("refuses 501 characters in Job title and names that field", async () => {
    const s = await setUp("Answers too long");
    const res = await sign(s, { ["field-" + s.job]: WORD_501, ["field-" + s.agree]: "on" });
    expect(res.status).toBe(303);
    const location = new URL(res.headers.get("location")!, "https://sign.kopi.example");
    expect(location.searchParams.getAll("f")).toEqual([s.job + ".long"]);
    expect(location.searchParams.get("msg")).toBe("check");
    expect(await statusOf(s)).not.toBe("SIGNED");
  });

  it("refuses an unticked required box and records nothing", async () => {
    const s = await setUp("Unticked box");
    const res = await sign(s, { ["field-" + s.job]: "Director" });
    const location = new URL(res.headers.get("location")!, "https://sign.kopi.example");
    expect(location.searchParams.getAll("f")).toEqual([s.agree + ".tick"]);
    expect(await statusOf(s)).not.toBe("SIGNED");
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: s.recipientId, value: "Director" } })).toBe(0);
  });

  it("refuses a 200-character unbroken answer in Company and never puts the typed text in the address", async () => {
    const s = await setUp("Unbroken answer");
    const typed = "a".repeat(200);
    const res = await sign(s, { ["field-" + s.job]: "Director", ["field-" + s.agree]: "on", ["field-" + s.company]: typed });
    const location = res.headers.get("location")!;
    expect(new URL(location, "https://sign.kopi.example").searchParams.getAll("f")).toEqual([s.company + ".fit"]);
    expect(location).not.toContain(typed);
  });

  it("lists several wrong fields in page order, then top to bottom", async () => {
    const s = await setUp("Several wrong");
    const res = await sign(s, { ["field-" + s.job]: WORD_501, ["field-" + s.company]: "a".repeat(200) });
    const f = new URL(res.headers.get("location")!, "https://sign.kopi.example").searchParams.getAll("f");
    // Page 2 is read top to bottom: Company sits above "I agree", so it comes first.
    expect(f).toEqual([s.job + ".long", s.company + ".fit", s.agree + ".tick"]);
  });

  it("signs once the answers are corrected: 500 characters fit, and the value is stored in full", async () => {
    const s = await setUp("Corrected answers");
    const res = await sign(s, { ["field-" + s.job]: WORD_500, ["field-" + s.agree]: "on" });
    expect(new URL(res.headers.get("location")!, "https://sign.kopi.example").searchParams.get("msg")).toBe("signed");
    const value = await db.esigningDocumentFieldValue.findFirstOrThrow({ where: { recipientId: s.recipientId, fieldDefinitionId: s.job } });
    expect(value.value).toBe(WORD_500.trim());
  });

  it("names the unticked box and its page in the message", () => {
    const entries = orderSignerFields([
      {
        id: "doc",
        fileName: "Share transfer.pdf",
        pageCount: 2,
        fields: [
          { id: "agree", type: "CHECKBOX", pageNumber: 2, xPercent: 0.1, yPercent: 0.6, widthPercent: 0.03, heightPercent: 0.03, label: "I agree", required: true, value: null, hasSignature: false },
        ],
      },
    ]);
    const message = fieldProblemText("tick", entries[0]!);
    expect(message).toContain("I agree");
    expect(message).toContain("page 2");
  });

  it("refuses each unticked confirmation by name and its own page, then signs with both ticked", async () => {
    const box = { type: "CHECKBOX" as const, x: 0.1, y: 0.5, width: 0.03, height: 0.03 };
    const s = await setUp("Confirmations on two pages", [
      { ...box, label: "I have read page one", page: 1 },
      { ...box, label: "I have read page two", page: 2 },
    ]);
    const one = s.byLabel("I have read page one");
    const two = s.byLabel("I have read page two");
    const session = await loadSigningSession(s.ctx, { recipientId: s.recipientId, accessVerified: true, now: new Date() });
    const entries = orderSignerFields(session.documents);
    const refusals: [Record<string, string>, string, string][] = [
      [{ ["field-" + one]: "on" }, two, "page 2"],
      [{ ["field-" + two]: "on" }, one, "page 1"],
    ];
    for (const [form, missing, page] of refusals) {
      const res = await sign(s, form);
      const f = new URL(res.headers.get("location")!, "https://sign.kopi.example").searchParams.getAll("f");
      expect(f).toEqual([missing + ".tick"]);
      expect(fieldProblemText("tick", entries.find((e) => e.id === missing)!)).toContain(page);
    }
    await sign(s, { ["field-" + one]: "on", ["field-" + two]: "on" });
    expect(await statusOf(s)).toBe("SIGNED");
  });

  it("signs a long name in a narrow box that has the height to break it", async () => {
    const s = await setUp("Narrow name box", [{ type: "NAME", label: "Full name", page: 1, x: 0.1, y: 0.3, width: 0.08, height: 0.05 }]);
    const res = await sign(s, { ["field-" + s.byLabel("Full name")]: "Balasubramaniam" });
    expect(new URL(res.headers.get("location")!, "https://sign.kopi.example").searchParams.get("msg")).toBe("signed");
    expect(await statusOf(s)).toBe("SIGNED");
  });

  it("refuses an answer that would print as question marks, says where the letters stand, and signs once they are changed", async () => {
    const s = await setUp("Letters no font prints");
    const typed = "Director ส ว";
    const res = await sign(s, { ["field-" + s.job]: typed, ["field-" + s.agree]: "on" });
    const location = new URL(res.headers.get("location")!, "https://sign.kopi.example");
    expect(location.searchParams.getAll("f")).toEqual([s.job + ".print.9-11"]);
    expect(decodeURIComponent(location.href)).not.toMatch(/[สว]|Director/);
    expect(await statusOf(s)).not.toBe("SIGNED");
    await sign(s, { ["field-" + s.job]: "Director", ["field-" + s.agree]: "on" });
    expect(await statusOf(s)).toBe("SIGNED");
  });

  it("never traps a signer whose name staff wrote in letters no font prints", async () => {
    const s = await setUp("Name staff wrote", [{ type: "NAME", label: "Full name", page: 1, x: 0.1, y: 0.3, width: 0.5, height: 0.05 }], "สมชาย");
    await sign(s, { ["field-" + s.byLabel("Full name")]: "สมชาย" });
    expect(await statusOf(s)).toBe("SIGNED");
  });
});
