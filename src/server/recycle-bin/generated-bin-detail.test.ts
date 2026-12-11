import { describe, expect, it } from "vitest";
import { formatDate } from "@/lib/time/format";
import { generatedBinDetail } from "./generated-bin-detail";

const createdAt = new Date("2026-12-03T10:00:00+08:00");

describe("generatedBinDetail", () => {
  it("joins company, template and version, status and created date", () => {
    expect(
      generatedBinDetail({
        status: "DRAFT",
        createdAt,
        templateVersion: 3,
        company: { name: "Kopi Lane Holdings" },
        template: { name: "Board resolution" },
      }),
    ).toBe("Kopi Lane Holdings · Board resolution v3 · Draft · Created " + formatDate(createdAt));
  });

  it("says when the company and the template are missing", () => {
    expect(generatedBinDetail({ status: "FINALIZED", createdAt, templateVersion: null, company: null, template: null })).toBe(
      "No company · No template · Finalized · Created " + formatDate(createdAt),
    );
  });

  it("leaves out the version when the template has none", () => {
    const detail = generatedBinDetail({
      status: "DRAFT",
      createdAt,
      templateVersion: null,
      company: null,
      template: { name: "Board resolution" },
    });
    expect(detail).toContain("Board resolution · ");
    expect(detail).not.toContain(" v");
  });
});
