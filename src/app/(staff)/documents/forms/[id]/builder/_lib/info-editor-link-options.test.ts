import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";
import { canEditInfoHtml } from "./can-edit-info-html";
import { INFO_EDITOR_LINK_OPTIONS } from "./info-editor-link-options";

// The link mark exactly as the editor builds it (StarterKit with these options), asked for the tag it writes.
function linkTag(options: unknown): { attrs: Record<string, unknown> } {
  const kit = StarterKit.configure({ link: options } as never);
  const extensions = (kit.config as unknown as { addExtensions: (this: unknown) => { name: string; options: unknown; config: Record<string, (this: unknown, arg?: unknown) => unknown> }[] }).addExtensions.call({ options: kit.options });
  const link = extensions.find((extension) => extension.name === "link");
  if (!link) throw new Error("no link mark");
  const defaults = link.config.addAttributes.call({ options: link.options, name: "link" }) as Record<string, { default: unknown }>;
  const attrs: Record<string, unknown> = { href: "https://example.test/zz" };
  for (const name of ["target", "rel", "class"]) attrs[name] = defaults[name]?.default ?? null;
  return { attrs };
}

const tagHtml = (attrs: Record<string, unknown>) =>
  "<p>See <a" + Object.entries(attrs).filter(([, value]) => value !== null && value !== undefined).map(([name, value]) => " " + name + '="' + String(value) + '"').join("") + ">this</a></p>";

describe("INFO_EDITOR_LINK_OPTIONS", () => {
  it("makes the editor write a link with only an href, which the editor-or-source check accepts", () => {
    const { attrs } = linkTag({ ...INFO_EDITOR_LINK_OPTIONS, protocols: [...INFO_EDITOR_LINK_OPTIONS.protocols] });
    expect(attrs).toEqual({ href: "https://example.test/zz", target: null, rel: null, class: null });
    expect(canEditInfoHtml(tagHtml(attrs))).toBe(true);
  });

  it("the editor's default link would have written target and rel, and the check would have refused it", () => {
    const { attrs } = linkTag({ openOnClick: false });
    expect(attrs.target).toBe("_blank");
    expect(canEditInfoHtml(tagHtml(attrs))).toBe(false);
  });
});
