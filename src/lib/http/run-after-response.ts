import { after } from "next/server";

// Runs the task after the response has been sent, when Next allows it (inside a request). Outside a request (tests, scripts)
// `after` throws, and the task runs now, so the caller still gets its side effects.
export async function runAfterResponse(task: () => Promise<void>): Promise<void> {
  try {
    after(task);
  } catch {
    await task();
  }
}
