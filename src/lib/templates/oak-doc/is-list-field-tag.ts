import { isItemFieldTag } from "./is-item-field-tag";

// True for a field about one entry of a list, the signers and authorised representatives of an agreement too.
export function isListFieldTag(tag: string): boolean {
  return isItemFieldTag(tag) || /^(signer|authorisedRepresentative)\./.test(tag);
}
