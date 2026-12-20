// Fills an empty made-up form: its questions, its settings, publishing (when it is not already published) and its responses.
// Fields and responses are raw seed writes, as an import leaves them; publishing goes through the service.
import type { Prisma, PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { formSettingsPatchSchema } from "../../../src/lib/forms/settings/form-settings-patch-schema";
import { mergeFormSettings } from "../../../src/lib/forms/settings/merge-form-settings";
import { newId } from "../../../src/lib/ids/new-id";
import { publishForm } from "../../../src/server/forms/publish-form";
import { insertUxResponses } from "./insert-ux-responses";
import { makeUxField } from "./ux/make-ux-field";
import type { UxForm } from "./ux/ux-form-types";

export async function buildUxFormBody(db: PrismaClient, ctx: Ctx, formId: string, def: UxForm): Promise<void> {
  await db.formField.createMany({
    data: def.fields.map((field, index) => ({
      ...makeUxField(field, index),
      id: newId(),
      workspaceId: ctx.workspaceId,
      formId,
    })),
  });
  const settings: Record<string, unknown> = mergeFormSettings({}, formSettingsPatchSchema.parse(def.settings));
  if (def.template) settings.template = def.template;
  Object.assign(settings, def.rawSettings);
  await db.form.update({ where: { id: formId }, data: { settings: settings as Prisma.InputJsonValue } });
  const form = await db.form.findUniqueOrThrow({ where: { id: formId }, select: { status: true } });
  if (form.status !== "PUBLISHED") await publishForm(ctx, formId);
  await insertUxResponses(db, ctx, formId, def.responses);
}
