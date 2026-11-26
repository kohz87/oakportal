import { db } from "@/lib/db/client";
import { uniqueSuffix } from "./unique-suffix";

export function makeWorkspace(label: string) {
  const suffix = uniqueSuffix();
  return db.workspace.create({
    data: { name: "Test " + label + " " + suffix, slug: "test-" + label + "-" + suffix },
  });
}
