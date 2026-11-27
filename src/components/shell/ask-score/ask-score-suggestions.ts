// The question chips under the Ask Score window, chosen from what the person is looking at (the mockup's list).
export function askScoreSuggestions(path: string, companyId?: string): string[] {
  if (companyId) return ["Summarise this client", "What is outstanding for this client?", "Draft reminders for this client's unsigned documents"];
  if (path.startsWith("/deadlines")) return ["Which Form C are still not filed?", "What is late and why?", "Draft reminders for everything waiting on signatures"];
  if (path.startsWith("/documents/esigning")) return ["Who has not signed yet?", "Draft reminders to everyone who has not signed"];
  if (path.startsWith("/money/billing")) return ["What can we bill this month?"];
  if (path.startsWith("/tasks")) return ["Which tasks are stuck?", "Who has the most work this week?"];
  if (path.startsWith("/companies")) return ["Which clients have something late?"];
  return ["What is late and why?", "What is due this week?", "Who has not signed yet?", "Who has the most work this week?"];
}
