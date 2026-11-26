import { ButtonLink } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listFeeTemplates } from "@/server/billing/fee-templates/list-fee-templates";
import type { ServiceVariantDto } from "@/server/catalog/to-service-variant-dto";
import { cadenceLabel } from "../_lib/cadence-label";
import type { AttachableRule } from "../_lib/list-attachable-rules";
import { archiveVariantAction } from "../actions/archive-variant-action";
import { ArchiveButton } from "./ArchiveButton";
import { FeeTemplateDialog } from "./FeeTemplateDialog";
import { VariantFormDialog } from "./VariantFormDialog";
import { VariantRulesDialog } from "./VariantRulesDialog";

export interface VariantRowProps {
  variant: ServiceVariantDto;
  rules: readonly AttachableRule[];
}

// One variant of a family: cadence, version and rule count, with its actions.
export async function VariantRow({ variant, rules }: VariantRowProps) {
  const templates = await listFeeTemplates(await requireCtx(), variant.id);
  const count = variant.ruleLinks.length;
  const ruleText = count === 1 ? "1 deadline rule" : count + " deadline rules";
  const cadence = cadenceLabel(variant.serviceCadence, variant.customCadenceLabel);
  return (
    <div className="li svc-row">
      <span className="a">
        <b>{variant.name}</b>
        <span>{variant.code + " · " + cadence + " · v" + variant.version + " · " + ruleText}</span>
      </span>
      <span className="svc-inline">
        <ButtonLink href="/setup/partials" size="sm">
          Edit wording
        </ButtonLink>
        <VariantRulesDialog variantId={variant.id} variantName={variant.name} links={variant.ruleLinks} rules={rules} />
        <FeeTemplateDialog variantId={variant.id} variantName={variant.name} templates={templates} />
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
        <ArchiveButton
          action={archiveVariantAction}
          name="variantId"
          value={variant.id}
          label="Archive"
          confirmText={"Archive " + variant.name + "? Client services that use it keep their link."}
        />
      </span>
    </div>
  );
}
