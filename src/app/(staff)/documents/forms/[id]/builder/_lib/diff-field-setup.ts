import { readInputType } from "@/lib/forms/input-type";
import type { FieldSetupPatch } from "@/server/forms/field-setup-patch-schema";
import type { FieldSetup } from "./field-setup";

// The values that changed between two settings, in the shape the save takes (only changed names present). Null when
// nothing changed. Information values go under info (body, url, caption, the flags, the tint and the FAQ), the rest at the top.
export function diffFieldSetup(original: FieldSetup, next: FieldSetup): FieldSetupPatch | null {
  const patch: FieldSetupPatch = {};
  const info: NonNullable<FieldSetupPatch["info"]> = {};
  const faq: NonNullable<NonNullable<FieldSetupPatch["info"]>["faq"]> = {};
  const o = original.info;
  const n = next.info;

  if (original.hint !== next.hint) patch.subtext = next.hint;
  if (original.placeholder !== next.placeholder) patch.placeholder = next.placeholder;
  if (original.helpTooltip.text !== next.helpTooltip.text) patch.helpText = next.helpTooltip.text;
  // Help text and its on/off go together: changing the text always sends the switch, so the stored form says whether it shows.
  if (original.helpTooltip.enabled !== next.helpTooltip.enabled || (patch.helpText !== undefined && next.helpTooltip.text.trim() !== "")) patch.tooltipEnabled = next.helpTooltip.enabled;
  if (original.helpTooltip.mode !== next.helpTooltip.mode) patch.tooltipMode = next.helpTooltip.mode;
  if (original.hideLabel !== next.hideLabel) patch.hideLabel = next.hideLabel;
  if (original.readOnly !== next.readOnly) patch.isReadOnly = next.readOnly;
  if (original.showOnSummary !== next.showOnSummary) patch.showOnSummary = next.showOnSummary;
  if (original.nameCheckRequired !== next.nameCheckRequired) patch.nameCheckMode = next.nameCheckRequired ? "strict" : "advisory";
  if (original.key !== next.key) patch.key = next.key;
  if (original.type !== next.type) patch.type = next.type;
  if (original.defaultValue !== next.defaultValue) patch.defaultValue = next.defaultValue === "" ? null : next.defaultValue;
  if (o.inputType !== n.inputType) patch.inputType = readInputType(n.inputType);

  if (o.body !== n.body) info.body = n.body;
  if (o.url !== n.url) info.url = n.url;
  if (o.caption !== n.caption) info.caption = n.caption;
  if (o.showInPdf !== n.showInPdf) info.showInPdf = n.showInPdf;
  if (o.inlineCard !== n.inlineCard) info.inlineCard = n.inlineCard;
  if (o.bare !== n.bare) info.bare = n.bare;
  if (o.stopsProgress !== n.stopsProgress) info.stopsProgress = n.stopsProgress;
  if (o.tint !== n.tint) info.tint = n.tint;
  if (JSON.stringify(o.faq.items) !== JSON.stringify(n.faq.items)) info.faqItems = n.faq.items;
  if (o.faq.defaultState !== n.faq.defaultState) faq.defaultState = n.faq.defaultState;
  if (o.faq.search !== n.faq.search) faq.search = n.faq.search;
  if (o.faq.mainToggle !== n.faq.mainToggle) faq.mainToggle = n.faq.mainToggle;
  if (o.faq.mainExpanded !== n.faq.mainExpanded) faq.mainExpanded = n.faq.mainExpanded;
  if (Object.keys(faq).length > 0) info.faq = faq;
  if (Object.keys(info).length > 0) patch.info = info;

  return Object.keys(patch).length > 0 ? patch : null;
}
