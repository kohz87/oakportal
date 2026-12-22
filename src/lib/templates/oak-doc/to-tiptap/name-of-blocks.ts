import { fieldLabel } from "@/lib/labels/field-label";
import { blockText } from "@/lib/templates/block-text";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { trimTitle } from "@/lib/templates/sections/trim-title";
import type { Block } from "./convert-types";

// A name for a section made of these blocks: its first heading, or its first words, with each field by its label.
export function nameOfBlocks(blocks: readonly Block[]): string {
  const named = blocks.find(({ node }) => node.type === "heading" && blockText(node).trim() !== "") ?? blocks.find(({ node }) => blockText(node).trim() !== "");
  const words = trimTitle(blockText(named?.node ?? { type: "paragraph" }).replace(FIELD_TOKEN, (_token, key: string) => fieldLabel(key))).split(" ");
  return trimTitle(words.slice(0, 8).join(" ") + (words.length > 8 ? "…" : "")) || "Untitled section";
}
