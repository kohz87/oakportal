export type PreviewMilestone = { key: string; label: string; date: string };

export type PreviewCycle = { key: string; label: string; dueDate: string; milestones: PreviewMilestone[] };

export type PreviewData = { occurrences: PreviewCycle[]; versionId: string };
