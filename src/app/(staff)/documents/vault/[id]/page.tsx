import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Card, PageHead, Pill } from "@/components/ui";
import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { NotFoundError } from "@/lib/errors";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { readableFileName } from "@/lib/labels/readable-file-name";
import { firstParam } from "@/lib/url/first-param";
import { getFinancialExtraction } from "@/server/vault/financial/get-financial-extraction";
import { getVaultDocument } from "@/server/vault/get-vault-document";
import { getVaultAiState } from "@/server/vault/get-vault-ai-state";
import { vaultFileKind } from "@/server/vault/vault-file-kind";
import { VAULT_CONTACT_OPTION_CAP } from "@/server/vault/option-cap";
import { listVaultContactOptions } from "@/server/vault/list-vault-contact-options";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { loadFinancialSummaries } from "@/server/vault/load-financial-summaries";
import { queueStatusLabel } from "@/server/vault/queue-status-label";
import type { PipelineStatus } from "@/generated/prisma/enums";
import { VaultBinButton } from "./_components/VaultBinButton";
import { VaultNoAiNotice } from "../_components/VaultNoAiNotice";
import { VaultMoreMenu } from "./_components/VaultMoreMenu";
import { VaultDetailTabs } from "./_components/VaultDetailTabs";
import { VaultDuplicateCard } from "./_components/VaultDuplicateCard";
import { VaultFileWithoutReadingButton } from "./_components/VaultFileWithoutReadingButton";
import { VaultMoveBackToReviewButton } from "./_components/VaultMoveBackToReviewButton";
import { VaultExtractedPanel } from "./_components/VaultExtractedPanel";
import { VaultHistoryList } from "./_components/VaultHistoryList";
import { VaultLinksPanel } from "./_components/VaultLinksPanel";
import { VaultSplitButton } from "./_components/VaultSplitButton";
import { VaultTagsPanel } from "./_components/VaultTagsPanel";
import { VaultViewer } from "./_components/VaultViewer";
import { pendingHeadAction } from "./_lib/pending-head-action";
import { splitBlockedReason } from "./_lib/split-blocked-reason";
import { withUploadEvent } from "./_lib/with-upload-event";
import { mergeOptionList } from "./_lib/merge-option-list";
import { queueStatusTone } from "../_lib/queue-status-tone";
import { loadCompanyChoices } from "../../../_shared/load-company-choices";
import { financialPanelMode } from "../_components/financial/financial-panel-mode";
import { FinancialSection } from "../_components/financial/FinancialSection";

export const metadata: Metadata = { title: "Vault document · Oakportal" };

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// One vault document: the viewer on the left, and details, tags, links and history in the side column.
export default async function Page({ params, searchParams }: PageProps) {
  const { id } = await params;
  const query = await searchParams;
  const term = (firstParam(query.q) ?? "").trim().slice(0, 200);
  // The page text opens from the header "…", or by itself when the person came here from a search.
  const showText = firstParam(query.text) === "1" || term !== "";
  const ctx = await requireCtx();
  let detail;
  try {
    detail = await getVaultDocument(ctx, id);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const [canApprove, companies, contacts, others, aiState] = await Promise.all([
    hasPermission(ctx, "vault", "approve"),
    loadCompanyChoices(ctx, [detail.document.companyId]),
    // A document with a company is linked to that company's contacts; without one, to anyone.
    listVaultContactOptions(ctx, { companyId: detail.document.companyId }),
    listVaultDocuments(ctx, { limit: 200, withCounts: false }),
    getVaultAiState(ctx),
  ]);
  const aiAvailable = aiState === "ready";
  const { document: doc, processing } = detail;
  const view = doc.deletedAt ? null : await getFinancialExtraction(ctx, { documentId: doc.id });
  const financialMode = financialPanelMode({
    category: doc.category,
    subCategory: doc.subCategory,
    hasReading: view !== null,
    deleted: Boolean(doc.deletedAt),
    byHand: firstParam(query.financial) === "1",
  });
  // A binned file has no reading view, so its review state is read on its own.
  const financialStatus = view?.reviewStatus ?? (doc.deletedAt ? (await loadFinancialSummaries(ctx, [doc.id])).get(doc.id)?.status : null);
  const statusLabel = queueStatusLabel(processing.pipelineStatus as PipelineStatus, financialStatus);
  const headAction = pendingHeadAction({
    documentId: doc.id,
    pending: statusLabel === "Pending review",
    deleted: Boolean(doc.deletedAt),
    financialMode,
    hasReading: view !== null,
    approved: view?.reviewStatus === "APPROVED",
  });
  const linkCandidates = others.rows.filter((row) => row.id !== doc.id).map((row) => ({ id: row.id, fileName: row.fileName }));
  const kind = vaultFileKind(doc.documentType, detail.file?.mimeType);
  const splitCount = detail.links.filter((link) => link.direction === "to" && (link.notes ?? "").startsWith("Split from")).length;
  const contactIds = detail.contacts.map((contact) => contact.contactId);
  return (
    <>
      <PageHead
        back="/documents/vault"
        breadcrumb={<Link href="/documents/vault">Document vault</Link>}
        title={readableFileName({ fileName: doc.fileName, originalFileName: doc.originalFileName, category: doc.category, companyName: detail.companyName, createdAt: doc.createdAt })}
        subtitle={(detail.companyName ?? "No company") + " · " + (doc.category ? humanizeEnum(doc.category) : "No category")}
        actions={
          <>
            <Pill tone={queueStatusTone(statusLabel)}>{statusLabel}</Pill>
            {doc.deletedAt ? null : (
              <>
                {/* Split needs pages to cut between: a file with fewer than two pages, or one that is not a PDF, has no Split button. */}
                {kind === "PDF" && (processing.pageCount ?? 0) >= 2 ? (
                  <VaultSplitButton
                    documentId={doc.id}
                    fileName={doc.fileName}
                    pageCount={processing.pageCount ?? 0}
                    blockedReason={splitBlockedReason(kind, processing.pageCount, processing.pipelineStatus, splitCount)}
                  />
                ) : null}
                <ButtonLink href={"/documents/esigning/new?doc=" + doc.id + "&back=" + encodeURIComponent("/documents/vault/" + doc.id)} icon="pen">
                  Send for signing
                </ButtonLink>
                <HandToScoreSlot kind="VAULT_DOCUMENT" resource="vault" resourceId={doc.id} />
                {canApprove && statusLabel === "Pending review" && view === null ? <VaultFileWithoutReadingButton documentId={doc.id} primary={headAction === null} /> : null}
                {canApprove && statusLabel === "Filed, not read" ? <VaultMoveBackToReviewButton documentId={doc.id} /> : null}
                {headAction ? (
                  <ButtonLink href={headAction.href} variant="primary">
                    {headAction.label}
                  </ButtonLink>
                ) : null}
              </>
            )}
            {doc.deletedAt ? <VaultBinButton documentId={doc.id} deleted /> : (
              <VaultMoreMenu
                documentId={doc.id}
                term={term}
                showText={showText}
                others={linkCandidates}
                details={{
                  documentId: doc.id,
                  fileName: doc.fileName,
                  subCategory: doc.subCategory,
                  contacts: mergeOptionList(contacts, detail.contacts.map((c) => ({ id: c.contactId, fullName: c.fullName }))),
                  contactIds,
                  contactsCapped: contacts.length >= VAULT_CONTACT_OPTION_CAP,
                  companyId: doc.companyId,
                }}
                facts={{
                  documentType: doc.documentType,
                  pageCount: processing.pageCount,
                  uploadedByName: doc.uploadedByName,
                  createdAt: doc.createdAt,
                  sizeBytes: detail.file?.sizeBytes ?? null,
                }}
              />
            )}
          </>
        }
      />
      {doc.deletedAt ? (
        <Card title="In the bin" subtitle={doc.deletedReason ?? "Restore it to see it in the vault again."}>
          <p className="mut">This document is hidden from the vault. Its file and history are kept.</p>
        </Card>
      ) : null}
      {!aiAvailable && !doc.deletedAt && view === null ? <VaultNoAiNotice place="document" needsDefault={aiState === "needsDefault"} /> : null}
      {detail.duplicates.status === "SUSPECTED" ? (
        <VaultDuplicateCard
          documentId={doc.id}
          originalId={detail.duplicates.original?.documentId ?? null}
          originalName={detail.duplicates.original?.fileName ?? null}
          reason={detail.duplicates.reason}
        />
      ) : null}
      <div className="row">
        <section className="card grow vault-stage">
          <VaultViewer
            kind={kind}
            fileName={doc.fileName}
            fileUrl={"/documents/vault/" + doc.id + "/file"}
            pages={detail.pages.map((page) => ({ pageNumber: page.pageNumber, text: page.text }))}
            highlight={term}
            showText={showText}
            aiTerms={[view?.vendorName, view?.documentNumber].filter((value): value is string => Boolean(value))}
          />
        </section>
        <aside className="side-col">
          <section className="card">
            <VaultDetailTabs
              items={[
                { value: "details", label: "Extracted" },
                { value: "tags", label: "Tags" },
                { value: "links", label: "Linked" },
                { value: "history", label: "History" },
              ]}
              panels={{
                details: (
                  <div className="stack vault-panel">
                    <VaultExtractedPanel
                      documentId={doc.id}
                      category={doc.category}
                      companyId={doc.companyId}
                      companies={mergeOptionList((companies ?? []).map((company) => ({ id: company.value, name: company.label })), detail.companyName && doc.companyId ? [{ id: doc.companyId, name: detail.companyName }] : [])}
                      reading={view}
                      showReading={financialMode === "form" || (financialMode !== "none" && view !== null)}
                    />
                  </div>
                ),
                tags: <VaultTagsPanel documentId={doc.id} category={doc.category} tags={detail.tags} />,
                links: (
                  <VaultLinksPanel
                    documentId={doc.id}
                    links={detail.links}
                    companyId={doc.companyId}
                    companyName={detail.companyName}
                    contacts={detail.contacts}
                  />
                ),
                history: (
                  <div className="stack vault-panel">
                    <VaultHistoryList history={withUploadEvent(detail.history, doc)} cut={detail.historyCut} />
                  </div>
                ),
              }}
            />
          </section>
        </aside>
      </div>
      {financialMode === "none" ? null : (
        <div id="financial">
        <FinancialSection
          documentId={doc.id}
          mode={financialMode}
          view={view}
          aiAvailable={aiAvailable}
          byHandHref={"/documents/vault/" + doc.id + "?financial=1"}
        />
        </div>
      )}
    </>
  );
}
