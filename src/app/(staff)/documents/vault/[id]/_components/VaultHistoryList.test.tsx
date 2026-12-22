import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { VaultHistoryList } from "./VaultHistoryList";

it("says when older entries were left out", () => {
  const history = [{ id: "e1", eventType: "UPLOADED", fromState: null, toState: null, reason: null, actorName: "Mei Ling Tan", createdAt: new Date("2026-12-01T02:30:00Z") }];
  expect(renderToStaticMarkup(<VaultHistoryList history={history} cut />)).toContain("Showing the latest 100 entries");
  expect(renderToStaticMarkup(<VaultHistoryList history={history} />)).not.toContain("Showing the latest");
});
