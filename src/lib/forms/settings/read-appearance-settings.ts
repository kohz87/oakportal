// The look of the public form (Oakcloud parseFormAppearanceSettings). The background image is read by
// readBackgroundImageUrl; the two opacities are whole percentages (default 40 and 100); the heading colour is upper-case
// #RRGGBB or null. No colour is ever printed into CSS here.
import { DEFAULT_BACKGROUND_OPACITY, DEFAULT_PANEL_OPACITY, type AppearanceSettings } from "@/lib/forms/settings/form-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readHexColour } from "@/lib/forms/read-json/read-hex-colour";
import { readPercent } from "@/lib/forms/read-json/read-percent";
import { readBackgroundImageUrl } from "@/lib/forms/settings/read-background-image-url";

export function readAppearanceSettings(s: unknown): AppearanceSettings {
  const record = asJsonRecord(s);
  return {
    backgroundImageUrl: readBackgroundImageUrl(record.backgroundImageUrl),
    backgroundImageOpacity: readPercent(record.backgroundImageOpacity, DEFAULT_BACKGROUND_OPACITY),
    panelOpacity: readPercent(record.panelOpacity, DEFAULT_PANEL_OPACITY),
    headingColor: readHexColour(record.headingColor, "long"),
  };
}
