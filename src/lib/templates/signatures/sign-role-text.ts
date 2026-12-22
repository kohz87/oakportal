import { formatTokenValue } from "@/lib/templates/format-token-value";
import { lookupPath } from "@/lib/templates/lookup-path";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import type { TemplateScope } from "@/lib/templates/render-types";

// What a person signs as, in plain words with its fields filled in ("Director of ZZ Kopi Pte. Ltd."). A field with no value is left out.
export function signRoleText(role: string, scope: TemplateScope): string {
  return role.replace(FIELD_TOKEN, (_token, key: string) => formatTokenValue(lookupPath(scope, key)) ?? "").trim().slice(0, 1000);
}
