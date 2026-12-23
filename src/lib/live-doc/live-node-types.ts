import { OAK_FIELD } from "@/lib/templates/sections/oak-node-schemas";
import { TEMPLATE_MARK_TYPES, TEMPLATE_NODE_TYPES } from "@/lib/templates/sections/template-node-types";

// What the editor of a live document can make, and so all that one may hold: everything a template may, with live fields and pictures. (A text
// style may also have a colour here.) A test compares both lists with the editor's own schema.
export const LIVE_NODE_TYPES: ReadonlySet<string> = new Set([...TEMPLATE_NODE_TYPES, OAK_FIELD, "image"]);
export const LIVE_MARK_TYPES: ReadonlySet<string> = TEMPLATE_MARK_TYPES;
