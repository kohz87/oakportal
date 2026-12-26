import type { SectionSettings } from "@/lib/templates/library/section-settings-schema";

// What a person can change on the page of a section, as it is sent. name is the reference name, label the name people see. header is null for a section that has none
// beside its wording. contentJson is the wording as text, "" when there is none.
export type SectionValues = { name: string; label: string; category: string; description: string; header: string | null; settings: SectionSettings; contentJson: string };
