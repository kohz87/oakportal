import { ButtonLink } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listFeeTemplates } from "@/server/billing/fee-templates/list-fee-templates";
import type { ServiceVariantDto } from "@/server/catalog/to-service-variant-dto";
import { defaultFeeText } from "../_lib/default-fee-text";
import { cadenceLabel } from "../_lib/cadence-label";
import { loadScopePartials } from "../_lib/load-scope-partials";
import { scopeLabel } from "../_lib/scope-label";
import { scopeSelectOptions } from "../_lib/scope-select-options";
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

// One variant of a family: cadence, version and fee, with Edit wording and Edit on the row; rules, fee and archive sit inside the Edit dialog.
export async function VariantRow({ variant, rules }: VariantRowProps) {
  const ctx = await requireCtx();
  const [templates, partials] = await Promise.all([
    listFeeTemplates(ctx, variant.id),
    // One read per request for the whole page. Without access to partials the scope field is left out of the Edit dialog.
    loadScopePartials(),
  ]);
  const scope = partials?.find((partial) => partial.id === variant.sowPartialId);
  const cadence = cadenceLabel(variant.serviceCadence, variant.customCadenceLabel);
  return (
    <div className="li svc-row">
      <span className="a">
        <b>{variant.name + " · v" + variant.version}</b>
        <span>{cadence + " · " + defaultFeeText(templates) + " · " + (scope ? "scope: " + scopeLabel(scope) : "no scope of work yet")}</span>
      </span>
      <span className="svc-inline">
        {/* An archived partial has no page, so it falls back to the list. */}
        <ButtonLink href={scope && !scope.archived ? "/setup/partials/" + scope.id : "/setup/partials"} size="sm">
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
            sowPartialId: variant.sowPartialId,
          }}
          scopeOptions={partials ? scopeSelectOptions(partials, variant.sowPartialId) : undefined}
          triggerLabel="Edit"
          size="sm"
          extras={
            <>
              <VariantRulesDialog variantId={variant.id} variantName={variant.name} links={variant.ruleLinks} rules={rules} />
              <FeeTemplateDialog variantId={variant.id} variantName={variant.name} templates={templates} />
              <ArchiveButton
                action={archiveVariantAction}
                name="variantId"
                value={variant.id}
                label="Archive"
                itemName={variant.name}
                confirmText="Client services that use it keep their link."
              />
            </>
          }
        />
      </span>
    </div>
  );
}
