import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));
vi.mock("./CompletionPoll", () => ({ CompletionPoll: ({ waitingFor }: { waitingFor: string }) => <i>polling for {waitingFor}</i> }));
vi.mock("../actions/retry-completion-action", () => ({ retryCompletionAction: async () => ({ ok: true }) }));

import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import type { EnvelopeView } from "../_lib/envelope-types";
import type { IssuedFile } from "../_lib/issued-files";
import { CompletionFilesCard } from "./CompletionFilesCard";

const envelope = { id: "e1", documents: [{ id: "d1", fileName: "Deed.pdf" }, { id: "d2", fileName: "Lease.pdf" }] } as unknown as EnvelopeView;
const file = (patch: Partial<IssuedFile>): IssuedFile => ({
  id: "a1",
  kind: "SIGNED_DOCUMENT",
  documentId: "d1",
  label: "Signed: Deed.pdf",
  fullName: "Signed: Deed.pdf",
  title: "Signed: Deed.pdf · 12/12/2026 10:00 · 2 KB",
  href: "/documents/esigning/e1/artifacts/a1/file",
  ...patch,
});

describe("CompletionFilesCard", () => {
  it("titles the card by what is happening to the files", () => {
    expect(renderToStaticMarkup(<CompletionFilesCard envelope={envelope} state={{ kind: "preparing" }} files={[]} mailLines={[]} canRetry={false} />)).toContain(
      "All signatures received, preparing files",
    );
    expect(renderToStaticMarkup(<CompletionFilesCard envelope={envelope} state={{ kind: "ready" }} files={[file({})]} mailLines={[]} canRetry={false} />)).toContain(
      "Files ready",
    );
    expect(
      renderToStaticMarkup(
        <CompletionFilesCard envelope={envelope} state={{ kind: "failed", reason: "x", nextTryAt: null }} files={[]} mailLines={[]} canRetry={false} />,
      ),
    ).toContain("Files could not be made");
    expect(renderToStaticMarkup(<CompletionFilesCard envelope={envelope} state={null} files={[]} mailLines={[]} canRetry={false} />)).toContain("Completion emails");
  });

  it("gives the reason and the next automatic try for a failed run", () => {
    const nextTryAt = new Date("2026-12-12T02:30:00Z");
    const html = renderToStaticMarkup(
      <CompletionFilesCard envelope={envelope} state={{ kind: "failed", reason: "Deed.pdf has changed since it was added to the envelope.", nextTryAt }} files={[]} mailLines={[]} canRetry={false} />,
    );
    expect(html).toContain("Deed.pdf has changed since it was added to the envelope.");
    expect(html).toContain("It is tried again automatically at about " + formatDateTimeSgt(nextTryAt) + ".");
  });

  it("says the automatic tries are used up when none are left", () => {
    const html = renderToStaticMarkup(
      <CompletionFilesCard envelope={envelope} state={{ kind: "failed", reason: "x", nextTryAt: null }} files={[]} mailLines={[]} canRetry={false} />,
    );
    expect(html).toContain("The automatic tries are used up.");
  });

  it("offers Try again only to someone who may make the files again", () => {
    const failed = { kind: "failed" as const, reason: "x", nextTryAt: null };
    expect(renderToStaticMarkup(<CompletionFilesCard envelope={envelope} state={failed} files={[]} mailLines={[]} canRetry={false} />)).not.toContain("Try again");
    expect(renderToStaticMarkup(<CompletionFilesCard envelope={envelope} state={failed} files={[]} mailLines={[]} canRetry />)).toContain("Try again");
  });

  it("names every signed file when there are two, each with its full name", () => {
    const files = [
      file({ id: "a1", documentId: "d1", label: "Signed: Deed.pdf", fullName: "Signed: Deed.pdf" }),
      file({ id: "a2", documentId: "d2", label: "Signed: Lease.pdf", fullName: "Signed: Lease.pdf", href: "/documents/esigning/e1/artifacts/a2/file" }),
    ];
    const html = renderToStaticMarkup(<CompletionFilesCard envelope={envelope} state={{ kind: "ready" }} files={files} mailLines={[]} canRetry={false} />);
    expect(html).toContain('aria-label="Signed: Deed.pdf"');
    expect(html).toContain('aria-label="Signed: Lease.pdf"');
    expect(html).toContain("New envelopes have one signed PDF per document and one certificate of completion.");
  });

  it("lists nothing for one signed file of one document, because the page header carries it", () => {
    const one = { ...envelope, documents: envelope.documents.slice(0, 1) };
    const html = renderToStaticMarkup(<CompletionFilesCard envelope={one} state={{ kind: "ready" }} files={[file({})]} mailLines={[]} canRetry={false} />);
    expect(html).not.toContain('class="esg-block"');
  });

  it("shows the completion mail lines as they are", () => {
    const html = renderToStaticMarkup(
      <CompletionFilesCard envelope={envelope} state={{ kind: "ready" }} files={[]} mailLines={["Completion emails sent to Ann Lee."]} canRetry={false} />,
    );
    expect(html).toContain("Completion emails sent to Ann Lee.");
  });

  it("lists the one signed file when there are more documents than that", () => {
    const html = renderToStaticMarkup(<CompletionFilesCard envelope={envelope} state={{ kind: "ready" }} files={[file({})]} mailLines={[]} canRetry={false} />);
    expect(html).toContain('href="/documents/esigning/e1/artifacts/a1/file"');
  });

  it("keeps refreshing after the files are ready only while a recent completion email has no result", () => {
    const recent = {
      ...envelope,
      status: "COMPLETED",
      pdfGenerationStatus: "COMPLETED",
      completedAt: new Date(),
      recipients: [{ id: "r1", name: "Ann Lee", email: "ann@example.test", type: "SIGNER", documentIds: ["d1"] }],
      completionCopyEmails: [],
      notifySignersOnCompletion: true,
      copyCcOnCompletion: true,
      events: [],
    } as unknown as EnvelopeView;
    const render = (view: EnvelopeView) => renderToStaticMarkup(<CompletionFilesCard envelope={view} state={{ kind: "ready" }} files={[]} mailLines={[]} canRetry={false} />);
    expect(render(recent)).toContain("polling for mail");
    expect(render({ ...recent, completedAt: new Date("2026-11-01T00:00:00Z") })).not.toContain("polling for");
  });
});
