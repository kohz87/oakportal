export interface StoredReviewSection {
  title: string;
  type: "text" | "bullet_list" | "key_value";
  content?: string;
  items?: string[];
  entries?: { label: string; value: string }[];
}

interface ReplySection {
  title: string;
  type: "text" | "bullet_list" | "key_value";
  content?: string | null;
  items?: string[];
  entries?: { label: string; value: string }[];
}

// Keeps only the sections the response page shows, in the shape readAiReview reads. Oakcloud's hidden "Recommended actions" section is
// dropped, text with no content and lists with no items are dropped, and at most eight sections are kept.
export function normalizeAiReviewSections(sections: readonly ReplySection[]): StoredReviewSection[] {
  const kept: StoredReviewSection[] = [];
  for (const section of sections) {
    const title = section.title.replace(/\s+/g, " ").trim();
    if (title === "" || /^recommended actions?$/i.test(title)) continue;
    if (section.type === "text") {
      const content = section.content?.trim() ?? "";
      if (content !== "") kept.push({ title, type: "text", content });
    } else if (section.type === "bullet_list") {
      const items = (section.items ?? []).map((item) => item.trim()).filter((item) => item !== "");
      if (items.length > 0) kept.push({ title, type: "bullet_list", items });
    } else {
      const entries = section.entries ?? [];
      if (entries.length > 0) kept.push({ title, type: "key_value", entries });
    }
    if (kept.length >= 8) break;
  }
  return kept;
}
