import { ButtonLink } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listFeeTemplates } from "@/server/billing/fee-templates/list-fee-templates";
import type { ServiceVariantDto } from "@/server/catalog/to-service-variant-dto";
import { defaultFeeText } from "../_lib/default-fee-text";
import { cadenceLabel } from "../_lib/cadence-label";
import { loadScopePartials } from "../_lib/load-scope-partials";
import { loadWordScopes } from "../_lib/load-word-scopes";
import { scopeLabel } from "../_lib/scope-label";
import { scopeSelectOptions } from "../_lib/scope-select-options";
import type { AttachableRule } from "../_lib/list-attachable-rules";
import { archiveVariantAction } from "../actions/archive-variant-action";
import { ConvertSectionButton } from "../../_components/ConvertSectionButton";
import { ArchiveButton } from "./ArchiveButton";
import { FeeTemplateDialog } from "./FeeTemplateDialog";
import { VariantFormDialog } from "./VariantFormDialog";
import { VariantRulesDialog } from "./VariantRulesDialog";

export interface VariantRowProps {
  variant: ServiceVariantDto;
  rules: readonly AttachableRule[];
}

// One variant of a family: cadence, version and fee, with Edit wording (Convert while the scope of work is still a Word file) and Edit on the row; rules, fee and archive sit inside the Edit dialog.
export async function VariantRow({ variant, rules }: VariantRowProps) {
  const ctx = await requireCtx();
  const [templates, partials, { scopes, canConvert }] = await Promise.all([
    listFeeTemplates(ctx, variant.id),
    // One read per request for the whole page. Without access to sections the scope field is left out of the Edit dialog.
    loadScopePartials(),
    loadWordScopes(),
  ]);
  const scope = partials?.find((partial) => partial.id === variant.sowPartialId);
  const word = scope && !scope.archived ? scopes.get(scope.id) : undefined;
  const cadence = cadenceLabel(variant.serviceCadence, variant.customCadenceLabel);
  return (
    <div className={word ? "li svc-row wide-text" : "li svc-row"}>
      <span className="a">
        <b>{variant.name + " · v" + variant.version}</b>
        <span>{cadence + " · " + defaultFeeText(templates) + " · " + (scope ? "scope: " + scopeLabel(scope) : "no scope of work yet")}</span>
        {word ? <span className="svc-word">{word.problem ? word.problem + (word.tryAgain ? "" : " Open it to write the wording again.") : "The scope is still a Word file. Convert it to edit it here."}</span> : null}
      </span>
      <span className="svc-inline">
        {/* An archived section has no page, so it falls back to the list. */}
        {scope && word && word.problem === null && canConvert ? (
          <ConvertSectionButton section={{ id: scope.id, name: scopeLabel(scope), version: word.version }} changes={word.changes} reach="New agreements for its services use the new version. Agreements already made keep their own wording." size="sm" />
        ) : (
          <ButtonLink href={scope && !scope.archived ? "/setup/sections/" + scope.id : "/setup/sections"} size="sm">
            {word ? "Open wording" : "Edit wording"}
          </ButtonLink>
        )}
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
