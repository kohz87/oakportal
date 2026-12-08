import type { FakeReply } from "./fake-graph-types";

// A deliberate network failure: the fetch rejects, as when the connection drops. A request nobody scripted is not this; it is recorded in
// fake.unscripted and fails expectAllScripted().
export function networkError(): FakeReply {
  return { networkError: true };
}
