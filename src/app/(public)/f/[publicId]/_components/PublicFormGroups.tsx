import { Fragment, type ReactNode } from "react";
import { buildRenderGroups } from "@/server/forms/public/build-render-groups";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormGroupCard } from "./PublicFormGroupCard";

export interface PublicFormGroupsProps {
  fields: readonly PublicFormField[];
  renderField: (field: PublicFormField) => ReactNode;
}

// Lays out a page's fields: a heading starts a card and the questions after it sit in that card. Each field is drawn by
// renderField, so the field rules (hints, tips, aria) apply inside a card too.
export function PublicFormGroups({ fields, renderField }: PublicFormGroupsProps) {
  return (
    <>
      {buildRenderGroups(fields).map((item, index) =>
        item.kind === "standalone" ? (
          <Fragment key={"s" + index}>{renderField(item.field)}</Fragment>
        ) : (
          <section key={"g" + index} className="pub-group">
            {item.heading ? renderField(item.heading) : null}
            {item.fields.length > 0 ? (
              <PublicFormGroupCard>
                {item.fields.map((field) => (
                  <Fragment key={field.key}>{renderField(field)}</Fragment>
                ))}
              </PublicFormGroupCard>
            ) : null}
          </section>
        ),
      )}
    </>
  );
}
