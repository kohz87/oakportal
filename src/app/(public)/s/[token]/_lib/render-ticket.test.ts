import { describe, expect, it } from "vitest";
import { createRenderTickets } from "./render-ticket";

// A slow font: the typed render awaits it, then writes its picture only while its ticket is still current.
async function slowRender(tickets: ReturnType<typeof createRenderTickets>, font: Promise<boolean>, written: string[], value: string) {
  const ticket = tickets.take();
  const loaded = await font;
  if (!tickets.isCurrent(ticket) || !loaded) return;
  written.push(value);
}

describe("createRenderTickets", () => {
  it("lets the newest render write once the font arrives", async () => {
    const tickets = createRenderTickets();
    const written: string[] = [];
    await slowRender(tickets, Promise.resolve(true), written, "Mei Ling Tan");
    expect(written).toEqual(["Mei Ling Tan"]);
  });
  it("drops an older render when a newer keystroke took a ticket", async () => {
    const tickets = createRenderTickets();
    const written: string[] = [];
    let release!: (loaded: boolean) => void;
    const slow = new Promise<boolean>((resolve) => (release = resolve));
    const first = slowRender(tickets, slow, written, "Mei");
    const second = slowRender(tickets, Promise.resolve(true), written, "Mei Ling");
    release(true);
    await Promise.all([first, second]);
    expect(written).toEqual(["Mei Ling"]);
  });
  it("drops a render still waiting on a slow font after Clear or a switch to Draw", async () => {
    const tickets = createRenderTickets();
    const written: string[] = [];
    let release!: (loaded: boolean) => void;
    const slow = new Promise<boolean>((resolve) => (release = resolve));
    const pending = slowRender(tickets, slow, written, "Mei Ling Tan");
    tickets.cancel();
    release(true);
    await pending;
    expect(written).toEqual([]);
  });
});
