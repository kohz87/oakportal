import "@/lib/validation/install-zod-messages";
import { ValidationError } from "@/lib/errors";
import { stageInputSchema } from "@/server/pipelines/schemas";
import { formText } from "../../_shared/form-text";
import { mergeFieldErrors } from "../../_shared/merge-field-errors";
import { buildStageInput, type StageInput } from "./build-stage-input";
import { keptSettingsFor } from "./kept-settings-for";
import { parseLimitDays } from "./parse-limit-days";
import { readFormSettings } from "./read-form-settings";

export interface StageFormRead {
  /** The stage input, or null when any field is wrong. */
  input: StageInput | null;
  /** Every wrong field, named as the form names its inputs. */
  errors: Record<string, string[]>;
}

// Reads the stage form and checks it step by step (the time limit, the stage settings, then the stage rules), keeping
// the messages of every step so the form can show all wrong fields at once.
export function readStageForm(formData: FormData): StageFormRead {
  const errors: Record<string, string[]> = {};
  const actionType = formText(formData, "actionType") ?? "";
  const attempt = <T>(step: () => T): T | null => {
    try {
      return step();
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      mergeFieldErrors(errors, err.fieldErrors);
      return null;
    }
  };
  const limitDays = attempt(() => parseLimitDays(formText(formData, "limitDays")));
  const input = attempt(() =>
    buildStageInput({
      name: formText(formData, "name") ?? "",
      description: formText(formData, "description") ?? null,
      actionType,
      isRequired: formData.get("isRequired") === "on",
      limitDays,
      branchTargetId: formText(formData, "branchTargetId"),
      checklist: String(formData.get("checklist") ?? ""),
      settings: readFormSettings(formData, actionType),
      keptSettings: keptSettingsFor(formText(formData, "originalActionType"), actionType, formText(formData, "keptSettings")),
    }),
  );
  if (input) {
    const parsed = stageInputSchema.safeParse(input);
    if (!parsed.success) {
      const issues: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) mergeFieldErrors(issues, { [issue.path.join(".") || "_form"]: [issue.message] });
      mergeFieldErrors(errors, issues);
    }
  }
  return Object.keys(errors).length > 0 ? { input: null, errors } : { input, errors };
}
