import Link from "next/link";
import { CONVERTER_VERSION } from "@/lib/templates/oak-doc/to-tiptap/converter-version";
import type { ConversionDetails } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";

export interface OlderConversionNoteProps {
  conversion: Pick<ConversionDetails, "converter" | "sourceTemplateId">;
}

// Says that a template was made from its Word file before Oakportal read such files as well as it does now. A template in use is never made anew by itself, so somebody has to know.
export function OlderConversionNote({ conversion: { converter, sourceTemplateId } }: OlderConversionNoteProps) {
  if (!(converter < CONVERTER_VERSION)) return null;
  return (
    <div className="li boxed" role="status">
      <span className="a">
        <b>Made from Word before Oakportal read Word files as well as it does now</b>
        <span>
          {converter < 3 ? "Dates print whole where the Word file asks for the day or the month alone, and names lose their capitals. " : "Some text may print differently from the Word file. "}
          <Link href={"/setup/templates/" + sourceTemplateId + "/convert"}>Make a new version from the Word template</Link>, check it, and choose Use this one. What was changed here by hand does not come along.
        </span>
      </span>
    </div>
  );
}
