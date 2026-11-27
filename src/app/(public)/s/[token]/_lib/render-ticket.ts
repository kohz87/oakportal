// A render ticket: each typed render takes a new one, and clearing or switching mode cancels every ticket handed out, so a
// render still waiting on the font never writes its picture afterwards.
export interface RenderTickets {
  take(): number;
  cancel(): void;
  isCurrent(ticket: number): boolean;
}

export function createRenderTickets(): RenderTickets {
  let current = 0;
  return {
    take: () => ++current,
    cancel: () => {
      current++;
    },
    isCurrent: (ticket) => ticket === current,
  };
}
