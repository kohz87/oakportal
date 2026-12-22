import { describe, expect, it } from "vitest";
import { nameMissingFields } from "./name-missing-fields";

describe("nameMissingFields", () => {
  it("names a gap in plain words and touches nothing else", () => {
    const html = nameMissingFields('<p><span class="tpl-missing">{{newDirector.name}}</span> {{meetingDate}} <span class="tpl-missing">ZZ</span></p>');
    expect(html).toMatch(/<span class="tpl-missing">new director name<\/span> \{\{meetingDate\}\} <span class="tpl-missing">ZZ<\/span>/i);
  });
});
