import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { holdsNodeType } from "@/lib/templates/sections/holds-node-type";
import { listSections } from "@/lib/templates/sections/list-sections";
import { OAK_AGREEMENT } from "@/lib/templates/sections/oak-node-schemas";
import { isAgreementRepeat } from "./is-agreement-repeat";

// Whether an Oakportal template prints something only a service agreement can give: its services, fees and companies, or whoever signs for it.
export function needsAgreement(contentJson: unknown): boolean {
  return isTiptapNode(contentJson) && (holdsNodeType(contentJson, OAK_AGREEMENT) || listSections(contentJson).some(({ attrs }) => isAgreementRepeat(attrs.repeat)));
}
