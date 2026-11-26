export type TaskSeed = {
  uen: string;
  title: string;
  pipeline: string;
  owner: string;
  due: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  completedStages: number;
  paused?: boolean;
  // Link the task to this company's earliest open deadline with this milestone key (or the earliest one of any status).
  deadlineMilestone?: string;
  note: string;
};

// The mockup's ten tasks (Client Onboarding and Form C), then five made-up ones. The mockup's Failed and Waiting
// states have no service (stages and tasks only reach NOT_STARTED, IN_PROGRESS, COMPLETED, PAUSED), so those
// tasks are seeded at their stage and keep the mockup's state in the note.
export const TASK_SEEDS: TaskSeed[] = [
  { uen: "202011987D", title: "Client Onboarding", pipeline: "Client Onboarding", owner: "Daniel Koh", due: "2026-11-24", priority: "HIGH", completedStages: 2, note: "Generate Contract failed: no fee schedule on the service" },
  { uen: "201955512R", title: "Client Onboarding", pipeline: "Client Onboarding", owner: "Daniel Koh", due: "2026-11-27", priority: "HIGH", completedStages: 3, note: "Resolution declined by Priya Raman" },
  { uen: "201604421M", title: "Client Onboarding", pipeline: "Client Onboarding", owner: "Arjun Nair", due: "2026-12-09", priority: "MEDIUM", completedStages: 3, note: "1 of 3 signed, Sarah Ong viewed today" },
  { uen: "201409876H", title: "Client Onboarding", pipeline: "Client Onboarding", owner: "Mei Ling Tan", due: "2026-12-02", priority: "MEDIUM", completedStages: 3, note: "Envelope sent Mon 16 Nov, not opened" },
  { uen: "201812345K", title: "Client Onboarding", pipeline: "Client Onboarding", owner: "Arjun Nair", due: "2026-12-04", priority: "MEDIUM", completedStages: 3, note: "Both signers viewed, none signed" },
  { uen: "201622240B", title: "Client Onboarding", pipeline: "Client Onboarding", owner: "Mei Ling Tan", due: "2026-11-26", priority: "MEDIUM", completedStages: 1, note: "Resolution draft ready for review" },
  { uen: "201733306W", title: "Client Onboarding", pipeline: "Client Onboarding", owner: "Mei Ling Tan", due: "2026-11-30", priority: "MEDIUM", completedStages: 2, note: "Tiered postpaid pricing applied" },
  { uen: "202202271C", title: "Client Onboarding", pipeline: "Client Onboarding", owner: "Mei Ling Tan", due: "2026-11-30", priority: "MEDIUM", completedStages: 0, note: "Waiting for BizFile upload" },
  { uen: "202305512N", title: "Client Onboarding", pipeline: "Client Onboarding", owner: "Arjun Nair", due: "2026-11-27", priority: "MEDIUM", completedStages: 0, note: "Confirm officers from BizFile" },
  { uen: "201921118E", title: "Form C, YA 2026", pipeline: "Annual compliance", owner: "Daniel Koh", due: "2026-11-19", priority: "MEDIUM", completedStages: 3, deadlineMilestone: "form-c-due", note: "Filed, IRAS acknowledgement attached" },
  { uen: "201409876H", title: "Annual return, FY 2026", pipeline: "Annual compliance", owner: "Mei Ling Tan", due: "2026-11-20", priority: "HIGH", completedStages: 1, deadlineMilestone: "annual-return-due", note: "Made up: figures prepared, director review outstanding" },
  { uen: "201812345K", title: "Annual return, FY 2026", pipeline: "Annual compliance", owner: "Mei Ling Tan", due: "2026-10-31", priority: "HIGH", completedStages: 1, deadlineMilestone: "annual-return-due", note: "Made up: overdue, director review not done" },
  { uen: "201511132Z", title: "Dormancy review, FY 2026", pipeline: "Annual compliance", owner: "Mei Ling Tan", due: "2026-12-15", priority: "LOW", completedStages: 0, paused: true, note: "Made up: client asked to pause until the new year" },
  { uen: "201955512R", title: "Annual compliance, FY 2026", pipeline: "Annual compliance", owner: "Daniel Koh", due: "2026-12-10", priority: "MEDIUM", completedStages: 0, deadlineMilestone: "agm-due", note: "Made up: board pack drafted" },
  { uen: "201604421M", title: "Form C, YA 2026", pipeline: "Annual compliance", owner: "Arjun Nair", due: "2026-11-30", priority: "HIGH", completedStages: 0, note: "Made up: accounts from the client awaited" },
];
