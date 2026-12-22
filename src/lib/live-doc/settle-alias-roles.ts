import { formatTokenValue } from "@/lib/templates/format-token-value";
import { lookupPath } from "@/lib/templates/lookup-path";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import type { TemplateScope } from "@/lib/templates/render-types";
import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isIdName } from "./is-id-name";
import type { PersonRef } from "./make-live-people";

// A signature block inside {{#each officers as officer}} says what its person signs as with {{officer.role}}. That name means nothing once the
// repeat is written out, so its value takes its place, and the block says whose it is, so that it goes when they do. An ID number stays a marked
// blank: its masked form must never print.
export function settleAliasRoles(node: TiptapNode, scope: TemplateScope, person: PersonRef | null): TiptapNode {
  if (Object.keys(scope.aliases).length === 0) return node;
  if (node.type !== OAK_SIGNATURE) return node.content ? { ...node, content: node.content.map((child) => settleAliasRoles(child, scope, person)) } : node;
  const role = String(node.attrs?.role).replace(FIELD_TOKEN, (token, key: string) => {
    const known = Object.hasOwn(scope.aliases, key.split(".")[0]!) && !isIdName(key.split(".").at(-1)!);
    return known ? (formatTokenValue(lookupPath(scope, key)) ?? "").replace(/[{}]/g, "") : token;
  });
  return { ...node, attrs: { ...node.attrs, role: role.trim().slice(0, 200), person } };
}
