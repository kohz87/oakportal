import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { loadRuleParameters } from "@/server/catalog/load-rule-parameters";
import { listRules } from "@/server/rules/list-rules";
import { enumOptions } from "./enum-options";

export type AttachableRuleParameter = { key: string; type: string; options: string[] };

export type AttachableRule = {
  id: string;
  code: string;
  name: string;
  parameters: AttachableRuleParameter[];
};

// Active deadline rules a variant can take, each with the parameters its defaults are typed by.
export async function listAttachableRules(ctx: Ctx): Promise<AttachableRule[]> {
  const rules = await listRules(ctx, { includeArchived: false });
  const loaded = await Promise.all(
    rules
      .filter((rule) => rule.isActive)
      .map(async (rule): Promise<AttachableRule | null> => {
        try {
          const parameters = await loadRuleParameters(ctx, rule.id);
          return {
            id: rule.id,
            code: rule.code,
            name: rule.name,
            parameters: parameters.map((parameter) => ({
              key: parameter.key,
              type: parameter.type,
              options: enumOptions(parameter.validation),
            })),
          };
        } catch (err) {
          if (err instanceof NotFoundError) return null;
          throw err;
        }
      }),
  );
  return loaded.filter((rule): rule is AttachableRule => rule !== null);
}
