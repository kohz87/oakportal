import fc from "fast-check";
import { expect, it } from "vitest";
import { batchBackHref } from "@/app/(staff)/money/agreements/_lib/batch-back-href";
import { atFromAddress } from "./at-from-address";
import { batchAddress } from "./batch-address";

const id = fc.stringMatching(/^[a-z0-9_-]{1,64}$/);

it("the address of a batch names its draft and its document, and is a way back an agreement page takes", () => {
  fc.assert(
    fc.property(id, fc.option(fc.record({ companyId: id, templateId: id })), (draftId, at) => {
      const address = batchAddress(draftId, at);
      const query = new URL("http://zz.test" + address).searchParams;
      expect(query.get("draft")).toBe(draftId);
      expect(atFromAddress(query.get("at"))).toEqual(at ?? undefined);
      // As it goes through the address of the page of the agreement.
      expect(batchBackHref(new URLSearchParams({ back: address }).get("back"))).toBe(address);
    }),
  );
});

it("anything else is no document and no way back", () => {
  fc.assert(
    fc.property(fc.anything(), (value) => {
      const at = atFromAddress(value);
      if (at) expect(value).toBe(at.companyId + "." + at.templateId);
      const back = batchBackHref(value);
      if (back !== null) expect(back.startsWith("/documents/generate?draft=")).toBe(true);
    }),
  );
  for (const wrong of ["//zz.test/documents/generate?draft=a", "https://zz.test/documents/generate?draft=a", "/documents/generate", "/money", ["a"], undefined]) expect(batchBackHref(wrong)).toBeNull();
});
