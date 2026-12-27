import type { SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { SignMark } from "@/lib/templates/signatures/sign-mark";
import { placeSignatures } from "@/lib/templates/signatures/place-signatures";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { liveBlockOwner } from "./live-block-owner";
import type { LiveDocument } from "./live-document";
import { livePieces } from "./live-pieces";

// The lines to fill in of the signature blocks a live document prints, each with whose it is: the same as the marks its paper carries (render-signature.ts), without printing it.
export function liveSignPlaces(live: LiveDocument): Pick<SignMark, "field" | "person">[] {
  // A block's place goes by its node, so each needs one of its own.
  const own = JSON.parse(JSON.stringify(live.doc)) as TiptapNode;
  const places = placeSignatures(livePieces(live, own), (person) => liveBlockOwner(live.state, person));
  return [...places].flatMap(([node, { person }]) => (node.attrs as SignatureAttrs).fields.map((field) => ({ field, person })));
}
