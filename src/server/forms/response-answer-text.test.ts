import { describe, expect, it } from "vitest";
import { responseAnswerText } from "./response-answer-text";

describe("responseAnswerText", () => {
  it("joins multiple-choice answers instead of counting them as files", () => {
    expect(responseAnswerText(["Accounting", "Tax"], "MULTIPLE_CHOICE")).toBe("Accounting, Tax");
    expect(responseAnswerText(["tax_filing", "annual_return"], "MULTIPLE_CHOICE")).toBe("Tax filing, Annual return");
  });
  it("counts uploaded files", () => {
    expect(responseAnswerText(["f1", "f2"], "FILE_UPLOAD")).toBe("2 files");
    expect(responseAnswerText(["f1"], "FILE_UPLOAD")).toBe("1 file");
  });
  it("shows text, days and masked ID numbers, and nothing for empty values", () => {
    expect(responseAnswerText("Mei Ling Tan", "SHORT_TEXT")).toBe("Mei Ling Tan");
    expect(responseAnswerText("2005-05-12", "SHORT_TEXT")).toBe("12 May 2005");
    expect(responseAnswerText({ masked: "S••••421D" })).toBe("S••••421D");
    expect(responseAnswerText([], "FILE_UPLOAD")).toBe("");
    expect(responseAnswerText(null)).toBe("");
  });
  it("writes a repeating group as one numbered line per entry", () => {
    expect(responseAnswerText([{ name: "A", role: "Director" }, { name: "B", role: "Secretary" }])).toBe("1. Name: A, Role: Director\n2. Name: B, Role: Secretary");
  });
});

describe("responseAnswerText for a repeating section", () => {
  it("shows only the mask of each ID number slot, never the encrypted text, and nothing for a cleared slot", () => {
    const text = responseAnswerText([{ masked: "S••••567D", encrypted: "v1:secret" }, { cleared: true }, { masked: "S••••001I", encrypted: "v1:other" }], undefined);
    expect(text).toBe("1. S••••567D\n3. S••••001I");
    expect(text).not.toContain("v1:");
    expect(text).not.toContain("Encrypted");
  });

  it("shows a list of choices per entry as one numbered line per entry", () => {
    expect(responseAnswerText([["A", "B"], [], ["C"]], "MULTIPLE_CHOICE")).toBe("1. A, B\n3. C");
  });
});

it("shows nothing for a list of only cleared ID slots", () => {
  expect(responseAnswerText([{ cleared: true }, { cleared: true }], undefined)).toBe("");
});

describe("responseAnswerText for one answer per entry", () => {
  it("lists the entries that have an answer as numbered lines, leaving blank entries out and keeping their numbers", () => {
    expect(responseAnswerText(["", "REG-1"], "SHORT_TEXT")).toBe("2. REG-1");
    expect(responseAnswerText(["Ann", "Bo"], "SHORT_TEXT")).toBe("1. Ann\n2. Bo");
  });
  it("prints nothing when every entry is blank", () => {
    expect(responseAnswerText(["", ""], "SHORT_TEXT")).toBe("");
  });

  it("keeps the entry number of an ID when an entry before it has none, and reads an imported list with an empty slot", () => {
    expect(responseAnswerText([{ masked: "S••••567D", encrypted: "v1:a" }, "", { masked: "S••••001I", encrypted: "v1:b" }], undefined)).toBe("1. S••••567D\n3. S••••001I");
    expect(responseAnswerText([null, "REG-1", null], "SHORT_TEXT")).toBe("2. REG-1");
  });
  it("never prints a drawn signature as text, and leaves a typed name alone", () => {
    expect(responseAnswerText("data:image/png;base64,iVBORw0KGgo=", "SIGNATURE")).toBe("Drawn signature");
    expect(responseAnswerText("data:image/webp;base64,UklGRg==", "SIGNATURE")).toBe("Drawn signature");
    expect(responseAnswerText("data:text/html,x", "SIGNATURE")).toBe("Signature could not be shown");
    expect(responseAnswerText(["data:image/png;base64,iVBORw0KGgo=", "data:image/jpeg;base64,/9j/4AAQ"], "SIGNATURE")).toBe("Drawn signature, Drawn signature");
    expect(responseAnswerText("Mei Ling Tan", "SIGNATURE")).toBe("Mei Ling Tan");
    // Only a signature question: any other text is shown as typed.
    expect(responseAnswerText("data:text note", "SHORT_TEXT")).toBe("data:text note");
  });
  it("shows an imported time with its zone instead of nothing", () => {
    // Regression: an object other than an ID mask used to read as blank, so a stored { time, timezone } showed no answer.
    expect(responseAnswerText({ time: "14:30", timezone: "Asia/Singapore" }, "SHORT_TEXT")).toBe("2:30 pm, Singapore");
  });
  it("reads the imported shareholding and position rows, and an older free-text summary, as they are", () => {
    expect(responseAnswerText([{ shareClass: "Ordinary", shares: "100" }], "SHORT_TEXT")).toBe("Share class: Ordinary, Shares: 100");
    expect(responseAnswerText([{ role: "Director", date: "2020-05-12" }], "SHORT_TEXT")).toBe("Role: Director, Date: 12 May 2020");
    expect(responseAnswerText("Two directors, 100 shares", "SHORT_TEXT")).toBe("Two directors, 100 shares");
  });
});


describe("responseAnswerText for a choice per entry with Other text", () => {
  const choices = { choices: [{ value: "a", label: "A" }, { value: "other", label: "Other" }], byKey: {} };
  it("shows a choice kept with its Other text as one numbered line per entry", () => {
    expect(responseAnswerText(["a", { value: "other", detailText: "Made up note" }], "SINGLE_CHOICE", choices)).toBe("1. A\n2. Other (Made up note)");
    expect(responseAnswerText([[{ value: "other", detailText: "Note" }], ["a"]], "MULTIPLE_CHOICE", choices)).toBe("1. Other (Note)\n2. A");
  });

  it("shows the list answers of each entry (arrays of arrays of rows) as numbered lines", () => {
    const value = [[{ fullName: "Mei Ling Tan", shares: 60 }, { fullName: "Arjun Nair", shares: 40 }], [{ fullName: "Bo Li", shares: 100 }]];
    expect(responseAnswerText(value, "LONG_TEXT")).toBe("1. Full name: Mei Ling Tan, Shares: 60; Full name: Arjun Nair, Shares: 40\n2. Full name: Bo Li, Shares: 100");
    expect(responseAnswerText([[{ fullName: "Bo Li" }]], "LONG_TEXT")).toBe("Full name: Bo Li");
  });
});
