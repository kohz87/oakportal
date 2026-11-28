// Company statuses after which the company no longer trades or files: its work (requests, billing, deadlines) stops.
const TERMINAL = new Set(["STRUCK_OFF", "DISSOLVED", "AMALGAMATED", "CONVERTED"]);

export function isTerminalCompanyStatus(status: string | null | undefined): boolean {
  return status != null && TERMINAL.has(status);
}

// Ends the audit summary of a service paused because the company reached a terminal status; moving it back to live finds them by it.
export const ENDED_PAUSE_SUFFIX = ": the company is struck off, dissolved, amalgamated or converted";
