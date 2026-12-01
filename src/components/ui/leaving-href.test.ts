import { describe, expect, it } from "vitest";
import { leavingHref, type ClickedLink } from "./leaving-href";

const HERE = "https://portal.example.com/companies/abc/edit";
const link = (patch: Partial<ClickedLink>): ClickedLink => ({ href: "https://portal.example.com/companies", target: "", download: false, button: 0, modified: false, ...patch });

describe("leavingHref", () => {
  it("gives the path of a link to another page", () => {
    expect(leavingHref(link({}), HERE)).toBe("/companies");
    expect(leavingHref(link({ href: "https://portal.example.com/tasks?status=OPEN#top" }), HERE)).toBe("/tasks?status=OPEN#top");
  });
  it("ignores a link that only moves within the same page", () => {
    expect(leavingHref(link({ href: HERE + "#notes" }), HERE)).toBeNull();
    expect(leavingHref(link({ href: HERE }), HERE)).toBeNull();
  });
  it("ignores new tabs, other mouse buttons, modifier keys and downloads", () => {
    expect(leavingHref(link({ target: "_blank" }), HERE)).toBeNull();
    expect(leavingHref(link({ button: 1 }), HERE)).toBeNull();
    expect(leavingHref(link({ modified: true }), HERE)).toBeNull();
    expect(leavingHref(link({ download: true }), HERE)).toBeNull();
  });
  it("ignores links to another site", () => {
    expect(leavingHref(link({ href: "https://other.example.org/companies" }), HERE)).toBeNull();
  });
  it("treats a link that opens in the same window like a plain link", () => {
    expect(leavingHref(link({ target: "_self" }), HERE)).toBe("/companies");
  });
  it("ignores an address that cannot be read", () => {
    expect(leavingHref(link({ href: "not a url" }), HERE)).toBeNull();
  });
});
