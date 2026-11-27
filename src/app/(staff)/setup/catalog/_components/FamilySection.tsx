import { Card, EmptyState, Pill } from "@/components/ui";
import type { ServiceFamilyDto } from "@/server/catalog/to-service-family-dto";
import type { AttachableRule } from "../_lib/list-attachable-rules";
import { archiveFamilyAction } from "../actions/archive-family-action";
import { ArchiveButton } from "./ArchiveButton";
import { FamilyFormDialog } from "./FamilyFormDialog";
import { VariantFormDialog } from "./VariantFormDialog";
import { VariantMoreMenu } from "./VariantMoreMenu";
import { VariantRow } from "./VariantRow";

export interface FamilySectionProps {
  family: ServiceFamilyDto;
  rules: readonly AttachableRule[];
}

// One service family: its details, its variants, and the family actions.
export function FamilySection({ family, rules }: FamilySectionProps) {
  return (
    <Card
      title={
        <>
          {family.name} <Pill tone="grey">{family.code}</Pill> <Pill tone={family.isActive ? "green" : "grey"}>{family.isActive ? "Active" : "Inactive"}</Pill>
        </>
      }
      subtitle={family.description ?? undefined}
      actions={
        <span className="svc-inline">
          <VariantFormDialog familyId={family.id} triggerLabel="Add variant" triggerIcon="plus" size="sm" />
          <VariantMoreMenu>
            <FamilyFormDialog
              family={{
                id: family.id,
                code: family.code,
                name: family.name,
                description: family.description,
                displayColor: family.displayColor,
                displayOrder: family.displayOrder,
              }}
              triggerLabel="Edit family"
              size="sm"
            />
            <ArchiveButton
              action={archiveFamilyAction}
              name="familyId"
              value={family.id}
              label="Archive"
              confirmText={"Archive " + family.name + "? Its variants must be archived first."}
            />
          </VariantMoreMenu>
        </span>
      }
    >
      <div className="list">
        {family.variants.length === 0 ? (
          <EmptyState title="No variants yet" description="Add a variant to offer this service." />
        ) : (
          family.variants.map((variant) => <VariantRow key={variant.id} variant={variant} rules={rules} />)
        )}
      </div>
    </Card>
  );
}
