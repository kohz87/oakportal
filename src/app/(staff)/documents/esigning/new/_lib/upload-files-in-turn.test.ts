import { describe, expect, it, vi } from "vitest";
import type { UploadOutcome } from "../actions/upload-document-action";
import { uploadFilesInTurn } from "./upload-files-in-turn";

const pdf = (name: string) => new File([new Uint8Array([37, 80, 68, 70])], name, { type: "application/pdf" });
const okResult = (envelopeId: string): UploadOutcome => ({
  ok: true,
  name: "x.pdf",
  envelopeId,
  envelopeDocumentId: "ed-" + envelopeId,
  pageCount: 1, hash: "zz",
});
const refused = (envelopeId: string | null, error: string): UploadOutcome => ({
  ok: false,
  error,
  fieldErrors: {},
  envelopeId,
});

function run(files: File[], envelopeId: string | null, upload: (form: FormData) => Promise<UploadOutcome>) {
  const onAdded = vi.fn();
  const onDraft = vi.fn();
  const sent: (string | null)[] = [];
  const recording = async (form: FormData) => {
    sent.push(form.get("envelopeId") as string);
    return upload(form);
  };
  return {
    sent,
    onAdded,
    onDraft,
    lines: () => uploadFilesInTurn({ files, envelopeId, companyId: null, upload: recording, onAdded, onDraft }),
  };
}

describe("uploadFilesInTurn", () => {
  it("adds three PDFs one at a time, the first creating the draft the others join", async () => {
    const run3 = run([pdf("a.pdf"), pdf("b.pdf"), pdf("c.pdf")], null, async () => okResult("e1"));
    expect(await run3.lines()).toEqual([]);
    expect(run3.sent).toEqual(["", "e1", "e1"]);
    expect(run3.onAdded).toHaveBeenCalledTimes(3);
  });

  it("still sends and adds the second PDF when the first is refused", async () => {
    const upload = vi.fn<(form: FormData) => Promise<UploadOutcome>>()
      .mockResolvedValueOnce(refused(null, "Password protected"))
      .mockResolvedValueOnce(okResult("e1"));
    const r = run([pdf("a.pdf"), pdf("b.pdf")], null, upload);
    expect(await r.lines()).toEqual(["a.pdf: Password protected"]);
    expect(r.onAdded).toHaveBeenCalledTimes(1);
    expect(r.onAdded).toHaveBeenCalledWith(okResult("e1"));
  });

  it("keeps the known draft id when a refusal comes back without one", async () => {
    const upload = vi.fn<(form: FormData) => Promise<UploadOutcome>>()
      .mockResolvedValueOnce(refused(null, "Too many pages"))
      .mockResolvedValueOnce(okResult("e1"));
    const r = run([pdf("a.pdf"), pdf("b.pdf")], "e1", upload);
    expect(await r.lines()).toEqual(["a.pdf: Too many pages"]);
    expect(r.sent).toEqual(["e1", "e1"]);
  });

  it("reports a file that throws and goes on to the next", async () => {
    const upload = vi.fn<(form: FormData) => Promise<UploadOutcome>>()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(okResult("e1"));
    const r = run([pdf("a.pdf"), pdf("b.pdf")], null, upload);
    expect(await r.lines()).toEqual([
      "a.pdf: could not be uploaded. Check that it is a PDF under 25 MB and try again.",
    ]);
    expect(r.onAdded).toHaveBeenCalledTimes(1);
  });

  it("never uploads a file that is not a PDF, and still adds the PDF after it", async () => {
    const docx = new File(["x"], "a.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    const upload = vi.fn(async () => okResult("e1"));
    const r = run([docx, pdf("b.pdf")], null, upload);
    const lines = await r.lines();
    expect(upload).toHaveBeenCalledTimes(1);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^a\.docx: not a PDF/);
    expect(r.onAdded).toHaveBeenCalledTimes(1);
  });

  it("calls onDraft with the id of a refused upload that has one", async () => {
    const r = run([pdf("a.pdf")], null, async () => refused("e9", "Password protected"));
    await r.lines();
    expect(r.onDraft).toHaveBeenCalledWith("e9");
  });

  it("sends no further file once told to stop", async () => {
    const upload = vi.fn(async () => okResult("e1"));
    let stop = false;
    await uploadFilesInTurn({
      files: [pdf("a.pdf"), pdf("b.pdf")],
      envelopeId: null,
      companyId: null,
      upload,
      onAdded: () => (stop = true),
      onDraft: () => undefined,
      stopped: () => stop,
    });
    expect(upload).toHaveBeenCalledTimes(1);
  });
});

describe("uploadFilesInTurn progress and title", () => {
  it("says which file it is on and sends the typed title with each one", async () => {
    const progress: [number, number, string][] = [];
    const titles: unknown[] = [];
    await uploadFilesInTurn({
      files: [pdf("a.pdf"), pdf("b.pdf")],
      envelopeId: null,
      companyId: null,
      title: "Board pack",
      onProgress: (done, total, name) => progress.push([done, total, name]),
      upload: async (form: FormData) => {
        titles.push(form.get("title"));
        return okResult("e1");
      },
      onAdded: () => undefined,
      onDraft: () => undefined,
    });
    expect(progress).toEqual([[0, 2, "a.pdf"], [1, 2, "b.pdf"]]);
    expect(titles).toEqual(["Board pack", "Board pack"]);
  });
});
