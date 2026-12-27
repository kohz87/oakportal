import fc from "fast-check";
import { expect, it } from "vitest";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { countOpenPoints } from "../count-open-points";
import { openPoints } from "../open-points";
import { unreachedPeople } from "./unreached-people";

const LIST = "repeat.authorisedRepresentatives";

// Regression: a representative with neither email nor phone number was orange in the list and in the text, and the page said "Nothing missing".
it("a representative nobody can reach is named wherever the text prints how to reach them, and keeps nothing from going", () => {
  const person = fc.record({ email: fc.constantFrom("", "zz@example.com"), phone: fc.constantFrom("", "+65 6000 0000") });
  fc.assert(
    fc.property(fc.array(person, { minLength: 1, maxLength: 4 }), fc.boolean(), (people, prints) => {
      const text = "{{authorisedRepresentative.name}}" + (prints ? " {{authorisedRepresentative.email}}{{authorisedRepresentative.phoneAfterEmail}}" : "");
      const live = makeLiveExample(
        { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ", "required"), repeat: "authorisedRepresentatives" }, content: [{ type: "paragraph", content: [{ type: "text", text }] }] }] },
        { [LIST]: people.map((one, at) => ({ key: "officer:" + at, values: { "authorisedRepresentative.name": "ZZ " + at, "authorisedRepresentative.email": one.email, "authorisedRepresentative.phone": one.phone, "authorisedRepresentative.phoneAfterEmail": one.phone && (one.email ? " / " : "") + one.phone } })) },
      );
      const names = people.flatMap((one, at) => (prints && !one.email && !one.phone ? ["ZZ " + at] : []));
      expect(unreachedPeople(live).map(({ name }) => name)).toEqual(names);
      const points = openPoints(live);
      expect((points.toCheck ?? []).length).toBe(names.length > 0 ? 1 : 0);
      for (const name of names) expect(points.toCheck![0]).toContain(name);
      expect(countOpenPoints(points)).toBe(0);
    }),
  );
});
