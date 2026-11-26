const RANK: Record<string, number> = { ACTIVE: 0, PAUSED: 1, ENDED: 2 };

// The service that shows in a roster cell when a company has several in one family: the most current status wins.
export function pickRosterCell<T extends { status: string }>(services: T[]): T | null {
  let best: T | null = null;
  for (const service of services) {
    if (best === null || (RANK[service.status] ?? 9) < (RANK[best.status] ?? 9)) best = service;
  }
  return best;
}
