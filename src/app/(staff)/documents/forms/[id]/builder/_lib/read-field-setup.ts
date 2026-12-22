import type { FormField } from "@/generated/prisma/client";
import { readInputType } from "@/lib/forms/input-type";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { tintOfColour } from "@/lib/forms/tint-of-colour";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { FieldSetup } from "./field-setup";

// Reads one stored question into the builder's settings. Text on an information block lives in subtext (its body, or the
// caption of an image, the text of a link); an image or link keeps its address in placeholder. Missing keys read as their defaults.
export function readFieldSetup(field: FormField, summaryKeys: ReadonlySet<string>): FieldSetup {
  const v = readFieldValidation(field.validation);
  const inputType = readInputType(field.inputType);
  const isInfo = inputType !== null && inputType.startsWith("info_");
  const isImage = inputType === "info_image";
  const isLink = inputType === "info_url";
  const hasUrl = isImage || isLink;
  const subtext = field.subtext ?? "";
  return {
    hint: isInfo ? "" : subtext,
    placeholder: isInfo ? "" : (field.placeholder ?? ""),
    helpTooltip: { enabled: v.tooltipEnabled, mode: v.tooltipMode, text: field.helpText ?? "" },
    hideLabel: field.hideLabel,
    readOnly: field.isReadOnly,
    showOnSummary: summaryKeys.has(field.key),
    nameCheckRequired: v.nameCheckMode !== "advisory",
    key: field.key,
    type: field.type,
    defaultValue: v.defaultValue ?? "",
    info: {
      inputType,
      body: isInfo && !hasUrl ? subtext : "",
      url: hasUrl ? (field.placeholder ?? "") : "",
      caption: hasUrl ? subtext : "",
      showInPdf: v.infoShowInPdf,
      inlineCard: v.infoInlineCard,
      bare: v.infoBareStyle,
      stopsProgress: v.infoStopsProgress,
      tint: tintOfColour(v.infoBackgroundColor),
      faq: {
        defaultState: v.faqDefaultState,
        search: v.faqSearchEnabled,
        mainToggle: v.faqMainToggleEnabled,
        mainExpanded: v.faqMainDefaultExpanded,
        items:
          inputType === "info_faq"
            ? readFieldOptions(field.options).map((choice) => ({ id: choice.value, header: choice.label, bodyHtml: choice.bodyHtml ?? "" }))
            : [],
      },
    },
  };
}
