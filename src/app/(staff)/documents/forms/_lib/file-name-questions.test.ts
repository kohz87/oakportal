import { describe, expect, it } from "vitest";
import type { FormFieldType } from "@/generated/prisma/enums";
import { fileNameQuestions } from "./file-name-questions";

const field = (key: string, type: FormFieldType, label: string | null = key) => ({ key, type, label });

describe("fileNameQuestions", () => {
  it("lists the questions whose answer can be part of a file name, in form order, with plain labels", () => {
    const list = fileNameQuestions(
      [field("name", "SHORT_TEXT", "<p>Full <b>name</b></p>"), field("kind", "DROPDOWN", null), field("check", "COMPANY_NAME_CHECK", "Company name")],
      new Set(),
    );
    expect(list).toEqual([
      { key: "name", label: "Full name" },
      { key: "kind", label: "kind" },
      { key: "check", label: "Company name" },
    ]);
  });

  it("leaves out text blocks, page breaks, files and signatures, which would name nothing or a code", () => {
    const fields = (["PARAGRAPH", "HTML", "PAGE_BREAK", "FILE_UPLOAD", "SIGNATURE"] as const).map((type) => field(type.toLowerCase(), type));
    expect(fileNameQuestions(fields, new Set())).toEqual([]);
  });

  it("leaves out questions inside a repeating section", () => {
    expect(fileNameQuestions([field("director", "SHORT_TEXT")], new Set(["director"]))).toEqual([]);
  });

  it("leaves out a key a file name cannot fill in, such as an imported one with a dash or a dot", () => {
    const fields = ["full-name", "full.name", "Full_name2"].map((key) => field(key, "SHORT_TEXT"));
    expect(fileNameQuestions(fields, new Set()).map((question) => question.key)).toEqual(["Full_name2"]);
  });

  it("shows coded characters in a label as the characters, decoded once, and keeps the key", () => {
    const fields = [
      field("address", "SHORT_TEXT", "<p>Name &amp; address</p>"),
      field("range", "SHORT_TEXT", "Shares&nbsp;&lt;10&gt; &quot;A&quot; &#39;B&#39;"),
      field("code", "SHORT_TEXT", "Type &amp;lt; here"),
      field("blank", "SHORT_TEXT", "<p>&nbsp;</p>"),
    ];
    expect(fileNameQuestions(fields, new Set())).toEqual([
      { key: "address", label: "Name & address" },
      { key: "range", label: "Shares <10> \"A\" 'B'" },
      { key: "code", label: "Type &lt; here" },
      { key: "blank", label: "blank" },
    ]);
  });
});
