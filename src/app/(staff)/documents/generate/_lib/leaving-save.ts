// The save of a batch whose page was just left, while it runs: whatever the server read before it ends is behind (GeneratePage waits for it). One for the browser tab, like the page itself.
export const leavingSave: { running: Promise<unknown> | null } = { running: null };
