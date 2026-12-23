import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FontKey } from "@/lib/templates/letter/document-fonts";
import { DocumentFontsProvider } from "./DocumentFontsProvider";
import { FontSelect, type FontSelectProps } from "./FontSelect";
import { SizeBox } from "./SizeBox";

describe("the font and size controls as they are drawn", () => {
  const pick = () => undefined;
  const draw = (fonts: FontKey[], props: Partial<FontSelectProps>) => renderToStaticMarkup(<DocumentFontsProvider fonts={fonts}><FontSelect label="Font" value="arial" onPick={pick} {...props} /></DocumentFontsProvider>);
  const names = (html: string) => [...html.matchAll(/<option[^>]*>([^<]*)</g)].map(([, name]) => name);

  describe("the font list", () => {
    it("offers the fonts this server has, and the one in use even when its file is gone", () => {
      expect(names(draw(["arial", "times"], {}))).toEqual(["Arial", "Times New Roman"]);
      expect(names(draw(["arial"], { value: "cambria" }))).toEqual(["Arial", "Cambria"]);
    });

    it("is blank for words in several fonts, and has a way back to the template's", () => {
      const mixed = draw(["arial"], { value: null, clearable: true });
      expect(mixed).toMatch(/<option value="" hidden=""[^>]*selected=""/);
      expect(names(mixed)).toEqual(["", "Template default", "Arial"]);
      expect(draw(["arial"], { value: "default", clearable: true })).toMatch(/<option value="default" selected=""/);
    });
  });

  describe("the size box", () => {
    it("shows the size of the selection, and is blank for several", () => {
      const value = (size: number | "default" | null) => /value="([^"]*)"/.exec(renderToStaticMarkup(<SizeBox label="Font size" value={size} onPick={pick} />))?.[1];
      expect([10.5, "default" as const, null].map(value)).toEqual(["10.5", "", ""]);
    });
  });
});
