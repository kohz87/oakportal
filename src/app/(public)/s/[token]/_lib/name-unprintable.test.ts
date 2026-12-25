import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseFieldProblems } from "./parse-field-problems";
import { nameUnprintable } from "./name-unprintable";
import { redirectToLink } from "./redirect-to-link";

const MESSAGE = '"Fee" on page 1 of ZZ.pdf has characters that can\'t be printed. Use other letters.';

describe("nameUnprintable", () => {
  it("names the characters at the places given, each once", () => {
    expect(nameUnprintable(MESSAGE, "  Mr ส ว ส ", [3, 5])).toBe('"Fee" on page 1 of ZZ.pdf has characters that can\'t be printed. Use other letters for: ส ว');
    expect(nameUnprintable(MESSAGE, "A 😀", [2])).toContain("for: 😀");
  });

  it("says so when the only one can't be seen", () => {
    expect(nameUnprintable(MESSAGE, "A\uFE0F", [1])).toBe(MESSAGE + " One of them can't be seen, so clear the box and type it again.");
  });

  it("stays as it is when the answer is not there", () => {
    expect(nameUnprintable(MESSAGE, "", [3])).toBe(MESSAGE);
  });

  it("finds the same characters again after the way through the address, which never holds them", () => {
    fc.assert(
      fc.property(fc.array(fc.constantFrom("a", "é", "ส", "ว", "😀", "김"), { minLength: 1, maxLength: 60 }), fc.uniqueArray(fc.nat(59), { minLength: 1, maxLength: 10 }), (letters, spots) => {
        const at = [...new Set(spots.map((spot) => spot % letters.length))].sort((x, y) => x - y);
        const location = redirectToLink("tok", "check", {}, [{ fieldId: "f1", why: "print", at }]).headers.get("location")!;
        expect(location).toMatch(/^\/s\/tok\?msg=check&f=f1\.print\.[\d-]+$/);
        const [problem] = parseFieldProblems(new URL(location, "https://sign.kopi.example").searchParams.getAll("f"));
        expect(problem).toEqual({ fieldId: "f1", why: "print", at });
        const named = nameUnprintable(MESSAGE, letters.join(""), problem!.at!).split("for: ")[1]!.split(" ");
        expect(new Set(named)).toEqual(new Set(at.map((place) => letters[place])));
      }),
    );
  });
});
