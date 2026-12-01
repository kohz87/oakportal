import { afterEach, describe, expect, it, vi } from "vitest";
import { clearNotificationMarks } from "./clear-notification-marks";
import { countUnreadNotifications } from "./count-unread-notifications";
import { markNotificationsRead } from "./mark-notifications-read";
import { notificationKey } from "./notification-key";
import { NOTIFICATIONS_READ_EVENT, NOTIFICATIONS_READ_LIMIT } from "./notification-read-keys";
import { notificationStorageKey } from "./notification-storage-key";
import { parseNotificationMarks } from "./parse-notification-marks";
import { readNotificationMarks } from "./read-notification-marks";
import { shortHash } from "./short-hash";
import type { NotificationItem } from "./types";

const overdue: NotificationItem = { id: "deadlines-overdue", title: "3 filings overdue", href: "/deadlines?overdue=1" };
const intake: NotificationItem = { id: "approvals", title: "2 items in the intake inbox" };
const declined: NotificationItem = { id: "envelope-e1", title: "Priya Raman declined an envelope" };

function fakeWindow() {
  const store = new Map<string, string>();
  const dispatched: string[] = [];
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      key: (i: number) => [...store.keys()][i] ?? null,
      get length() {
        return store.size;
      },
    },
    dispatchEvent: (event: Event) => {
      dispatched.push(event.type);
      return true;
    },
  });
  return { store, dispatched };
}

afterEach(() => vi.unstubAllGlobals());

describe("notification read marks", () => {
  it("keys an item by id and a hash of its wording, so a changed count is unread again", () => {
    expect(notificationKey(overdue)).toBe("deadlines-overdue|" + shortHash("3 filings overdue"));
    expect(notificationKey({ ...overdue, title: "4 filings overdue" })).not.toBe(notificationKey(overdue));
  });

  it("counts the items not yet read", () => {
    expect(countUnreadNotifications([overdue, intake], new Set())).toBe(2);
    expect(countUnreadNotifications([overdue, intake], new Set([notificationKey(overdue)]))).toBe(1);
    expect(countUnreadNotifications([], new Set())).toBe(0);
  });

  it("parses the stored text into a set and ignores blank lines", () => {
    expect(parseNotificationMarks("")).toEqual(new Set());
    expect(parseNotificationMarks("a|x\n\nb|y")).toEqual(new Set(["a|x", "b|y"]));
  });

  it("remembers marks, merges with earlier ones and tells the bells", () => {
    const { store, dispatched } = fakeWindow();
    markNotificationsRead("u1:w1", ["a|x"]);
    markNotificationsRead("u1:w1", ["b|y", "a|x"]);
    expect(parseNotificationMarks(readNotificationMarks("u1:w1"))).toEqual(new Set(["a|x", "b|y"]));
    expect(store.size).toBe(1);
    expect(dispatched).toEqual([NOTIFICATIONS_READ_EVENT, NOTIFICATIONS_READ_EVENT]);
  });

  it("keeps each person's and each workspace's marks apart", () => {
    const { store } = fakeWindow();
    markNotificationsRead("u1:w1", ["a|x"]);
    expect(readNotificationMarks("u2:w1")).toBe("");
    expect(readNotificationMarks("u1:w2")).toBe("");
    markNotificationsRead("u2:w1", ["b|y"]);
    expect(parseNotificationMarks(readNotificationMarks("u1:w1"))).toEqual(new Set(["a|x"]));
    expect([...store.keys()].sort()).toEqual([notificationStorageKey("u1:w1"), notificationStorageKey("u2:w1")]);
    expect(notificationStorageKey("u1:w1")).toBe("op_notifications_read:u1:w1");
  });

  it("never stores the wording of a notification, which can hold a person's name", () => {
    const { store } = fakeWindow();
    markNotificationsRead("u1:w1", [notificationKey(declined), notificationKey(overdue)]);
    const stored = [...store.values()].join("\n");
    expect(stored).not.toContain("Priya");
    expect(stored).not.toContain("declined");
    expect(stored).not.toContain("filings");
    expect(stored).toContain("envelope-e1|");
  });

  it("keeps only the newest marks", () => {
    fakeWindow();
    markNotificationsRead("u1:w1", Array.from({ length: NOTIFICATIONS_READ_LIMIT + 5 }, (_, i) => "k" + i + "|t"));
    const kept = parseNotificationMarks(readNotificationMarks("u1:w1"));
    expect(kept.size).toBe(NOTIFICATIONS_READ_LIMIT);
    expect(kept.has("k0|t")).toBe(false);
  });

  it("clears every person's marks on sign-out and leaves other storage alone", () => {
    const { store } = fakeWindow();
    markNotificationsRead("u1:w1", ["a|x"]);
    markNotificationsRead("u2:w2", ["b|y"]);
    store.set("op_theme", "dark");
    clearNotificationMarks();
    expect([...store.keys()]).toEqual(["op_theme"]);
  });

  it("reads as empty when storage throws", () => {
    vi.stubGlobal("window", { localStorage: { getItem: () => { throw new Error("blocked"); } } });
    expect(readNotificationMarks("u1:w1")).toBe("");
  });
});
