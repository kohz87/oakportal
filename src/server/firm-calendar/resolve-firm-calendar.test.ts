import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { expectAllScripted } from "../../../tests/helpers/fake-graph/expect-all-scripted";
import { graphErrorReply } from "../../../tests/helpers/fake-graph/graph-error-reply";
import { installFakeGraph } from "../../../tests/helpers/fake-graph/install-fake-graph";
import { resolveFirmCalendar } from "./resolve-firm-calendar";

const CALENDARS = "/users/:mb/calendars";
beforeEach(() => clearTokenCache());
afterEach(() => expectAllScripted());

describe("resolveFirmCalendar", () => {
  it("finds the calendar by its name and makes none", async () => {
    const fake = installFakeGraph().on("GET", CALENDARS, { json: { value: [{ id: "c-other", name: "Calendar" }, { id: "c-firm", name: "Oakportal Deadlines " }] } });
    expect(await resolveFirmCalendar("tok", "office@firm.example", "Oakportal deadlines", null)).toEqual({ calendarId: "c-firm", created: false, rememberedExists: false });
    expect(fake.requests.map((r) => r.method)).toEqual(["GET"]);
    expect(fake.requests[0]?.path).toBe("/users/office@firm.example/calendars");
  });

  it("finds it again when no id was kept (a restore emptied the table)", async () => {
    installFakeGraph().on("GET", CALENDARS, { json: { value: [{ id: "c-firm", name: "Oakportal deadlines" }] } });
    expect((await resolveFirmCalendar("tok", "office@firm.example", "Oakportal deadlines", null)).created).toBe(false);
  });

  it("creates the calendar when none has that name", async () => {
    const fake = installFakeGraph().on("GET", CALENDARS, { json: { value: [{ id: "c-other", name: "Calendar" }] } }).on("POST", CALENDARS, { status: 201, json: { id: "c-new" } });
    expect(await resolveFirmCalendar("tok", "office@firm.example", "Oakportal deadlines", "c-other")).toEqual({ calendarId: "c-new", created: true, rememberedExists: true });
    expect(fake.calls("POST", CALENDARS)[0]?.body).toEqual({ name: "Oakportal deadlines" });
  });

  it("of several with the name, prefers the one it kept", async () => {
    installFakeGraph().on("GET", CALENDARS, { json: { value: [{ id: "c-a", name: "Oakportal deadlines" }, { id: "c-b", name: "Oakportal deadlines" }] } });
    expect((await resolveFirmCalendar("tok", "office@firm.example", "Oakportal deadlines", "c-b")).calendarId).toBe("c-b");
  });

  it("does not create a calendar when the lookup is refused", async () => {
    installFakeGraph().on("GET", CALENDARS, graphErrorReply(403, "ErrorAccessDenied"));
    await expect(resolveFirmCalendar("tok", "office@firm.example", "Oakportal deadlines", null)).rejects.toMatchObject({ status: 403 });
  });
});
