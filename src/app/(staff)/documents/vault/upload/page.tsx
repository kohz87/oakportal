import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui";
import { DocumentCategory } from "@/generated/prisma/enums";
import { requireCtx } from "@/lib/auth/require-ctx";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { getVaultAiState } from "@/server/vault/get-vault-ai-state";
import { listFinancialModelOptions } from "@/server/vault/financial/list-financial-model-options";
import { loadCompanyChoices } from "../../../_shared/load-company-choices";
import { readCompanyScope } from "../../../_shared/read-company-scope";
import { VaultNoAiNotice } from "../_components/VaultNoAiNotice";
import { VaultUploadPanel } from "./_components/VaultUploadPanel";

export const metadata: Metadata = { title: "Upload to the vault · Oakportal" };

// Upload files for the vault. Each file is sent on its own, and each row shows its own state.
export default async function Page() {
  const ctx = await requireCtx();
  const scopeId = await readCompanyScope(ctx);
  const [companies, models, aiState] = await Promise.all([loadCompanyChoices(ctx, [scopeId]), listFinancialModelOptions(ctx), getVaultAiState(ctx)]);
  return (
    <>
      <PageHead
        back="/documents/vault"
        breadcrumb={<Link href="/documents/vault">Document vault</Link>}
        title="Upload to the vault"
        subtitle="Invoices, receipts, bank statements, BizFiles and contracts"
      />
      {models.models.length === 0 ? <VaultNoAiNotice place="upload" needsDefault={aiState === "needsDefault"} /> : null}
      {/* No key: the top-bar company only seeds the picker, so a change there never wipes files already listed. */}
      <VaultUploadPanel
        initialCompanyId={companies?.some((company) => company.value === scopeId) ? (scopeId ?? "") : ""}
        companies={(companies ?? []).map((company) => ({ id: company.value, name: company.label }))}
        categories={Object.values(DocumentCategory).map((value) => ({ value, label: humanizeEnum(value) }))}
        models={models}
      />
    </>
  );
}
