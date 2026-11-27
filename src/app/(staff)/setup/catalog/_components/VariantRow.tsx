import { ButtonLink } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listFeeTemplates } from "@/server/billing/fee-templates/list-fee-templates";
import type { ServiceVariantDto } from "@/server/catalog/to-service-variant-dto";
import { defaultFeeText } from "../_lib/default-fee-text";
import { cadenceLabel } from "../_lib/cadence-label";
import type { AttachableRule } from "../_lib/list-attachable-rules";
import { archiveVariantAction } from "../actions/archive-variant-action";
import { ArchiveButton } from "./ArchiveButton";
import { FeeTemplateDialog } from "./FeeTemplateDialog";
import { VariantFormDialog } from "./VariantFormDialog";
import { VariantMoreMenu } from "./VariantMoreMenu";
import { VariantRulesDialog } from "./VariantRulesDialog";

export interface VariantRowProps {
  variant: ServiceVariantDto;
  rules: readonly AttachableRule[];
}

// One variant of a family: cadence, version and fee, with Edit wording and Edit on the row and the rest under More.
export async function VariantRow({ variant, rules }: VariantRowProps) {
  const templates = await listFeeTemplates(await requireCtx(), variant.id);
  const cadence = cadenceLabel(variant.serviceCadence, variant.customCadenceLabel);
  return (
    <div className="li svc-row">
      <span className="a">
        <b>{variant.name + " · v" + variant.version}</b>
        <span>{cadence + " · " + defaultFeeText(templates) + " · scope from partial SOW"}</span>
      </span>
      <span className="svc-inline">
        <ButtonLink href="/setup/partials" size="sm">
          Edit wording
        </ButtonLink>
        <VariantFormDialog
          familyId={variant.familyId}
          variant={{
            id: variant.id,
            code: variant.code,
            name: variant.name,
            description: variant.description,
            serviceCadence: variant.serviceCadence,
            customCadenceLabel: variant.customCadenceLabel,
            displayOrder: variant.displayOrder,
            monitoringProfiles: variant.monitoringProfiles,
          }}
          triggerLabel="Edit"
          triggerIcon="pen"
          size="sm"
        />
        <VariantMoreMenu>
          <VariantRulesDialog variantId={variant.id} variantName={variant.name} links={variant.ruleLinks} rules={rules} />
          <FeeTemplateDialog variantId={variant.id} variantName={variant.name} templates={templates} />
          <ArchiveButton
            action={archiveVariantAction}
            name="variantId"
            value={variant.id}
            label="Archive"
            confirmText={"Archive " + variant.name + "? Client services that use it keep their link."}
          />
        </VariantMoreMenu>
      </span>
    </div>
  );
}
