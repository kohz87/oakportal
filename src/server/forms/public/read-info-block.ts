import { tintOfColour } from "@/lib/forms/tint-of-colour";
import { readInputType } from "@/lib/forms/input-type";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { InfoBlock, RichContent } from "./public-form-view";
import { plainTextOfHtml } from "./plain-text-of-html";
import { toRichContent } from "./to-rich-content";

export interface InfoBlockRow {
  type: string;
  inputType: string | null;
  label: string | null;
  subtext: string | null;
  helpText: string | null;
  placeholder: string | null;
  validation: unknown;
}

// A stored info block (a PARAGRAPH or HTML field) as the public page and the preview read it. FAQ blocks are read
// by read-faq-block, so an info_faq here is a text block with no body.
export function readInfoBlock(row: InfoBlockRow): InfoBlock | null {
  if (row.type !== "PARAGRAPH" && row.type !== "HTML") return null;
  // Only the listed protocols, and no credentials; anything else reads as no address.
  const safeAddress = (raw: string | null, protocols: readonly string[]): string | null => {
    if (raw === null || raw.trim() === "") return null;
    try {
      const url = new URL(raw.trim());
      if (!protocols.includes(url.protocol)) return null;
      if (url.username !== "" || url.password !== "") return null;
      return url.toString();
    } catch {
      return null;
    }
  };
  const inputType = readInputType(row.inputType);
  const rules = readFieldValidation(row.validation);
  const bare = rules.infoBareStyle === true && (inputType === null || inputType === "info_text" || inputType === "info_url");
  const sides = [rules.infoPaddingTopPx, rules.infoPaddingRightPx, rules.infoPaddingBottomPx, rules.infoPaddingLeftPx];
  const clean = sides.map((value) => (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 80 ? value : null));
  const padding = clean.every((value) => value === null)
    ? bare ? { top: 0, right: 0, bottom: 0, left: 0 } : null
    : { top: clean[0]!, right: clean[1]!, bottom: clean[2]!, left: clean[3]! };
  const base = {
    level: null as InfoBlock["level"],
    title: null as string | null,
    body: null as RichContent | null,
    url: null as string | null,
    tint: bare ? null : tintOfColour(rules.infoBackgroundColor),
    bare,
    inline: rules.infoInlineCard === true,
    padding,
    invalidUrl: false,
  };
  const subtext = row.subtext?.trim() ? row.subtext : null;
  const label = row.label?.trim() ? row.label : null;
  if (inputType === "info_heading_1" || inputType === "info_heading_2" || inputType === "info_heading_3") {
    const description = subtext !== null && label !== null ? toRichContent(plainTextOfHtml(subtext)) : null;
    return {
      ...base,
      kind: "heading",
      level: inputType === "info_heading_1" ? 1 : inputType === "info_heading_2" ? 2 : 3,
      title: plainTextOfHtml(label ?? subtext ?? ""),
      body: description,
    };
  }
  if (inputType === "info_image") {
    const url = safeAddress(row.placeholder, ["https:"]);
    return {
      ...base,
      kind: "image",
      title: plainTextOfHtml(subtext ?? label ?? "") || null,
      body: subtext === null ? null : toRichContent(plainTextOfHtml(subtext)),
      url,
      invalidUrl: url === null,
    };
  }
  if (inputType === "info_url") {
    const url = safeAddress(row.placeholder, ["http:", "https:"]);
    return {
      ...base,
      kind: "link",
      title: plainTextOfHtml(subtext ?? label ?? row.placeholder ?? "") || null,
      url,
      invalidUrl: url === null,
    };
  }
  const help = row.helpText?.trim() ? row.helpText : null;
  const bodySource = subtext ?? help ?? label;
  return { ...base, kind: "text", body: inputType === "info_faq" ? null : toRichContent(bodySource) };
}
