import type { LiveSource } from "./live-state-schema";

// Where a value came from, in words: "Typed by ZZ Marcus", "Kopi Lane Holdings's record". name is the person who set it, note the record it
// was copied from.
export function liveSourceText({ source, note, name }: { source: LiveSource; note: string | null; name: string | null }): string {
  switch (source) {
    case "person":
      return name ? "Typed by " + name : "Typed for this document";
    case "batch":
      return name ? "Given by " + name + " when it was made" : "Given when it was made";
    case "company":
      return note ? "The record of " + note : "The company's record";
    case "contact":
      return note ? "The contact " + note : "The company's main contact";
    case "firm":
      return "Your firm's details";
    case "service":
      return "The company's services";
    case "agreement":
      return note ? "The agreement, " + note : "The agreement";
    case "form":
      return "A form";
    case "date":
      return "The day it was made";
  }
}
