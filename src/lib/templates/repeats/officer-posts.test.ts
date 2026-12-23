import { describe, expect, it } from "vitest";
import { OfficerRole } from "@/generated/prisma/enums";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { liveListName } from "@/lib/live-doc/people/live-list-name";
import { officerRolesForTag } from "@/lib/templates/oak-doc/officer-roles-for-tag";
import { personListSchema } from "@/lib/templates/sections/oak-node-schemas";
import { OFFICER_POSTS } from "./officer-posts";
import { postLabel } from "./post-label";
import { repeatListTag } from "./repeat-list-tag";

const section = { id: "a", title: "ZZ", repeat: "officers" as const };

describe("the posts of an officers section", () => {
  it("are those of the records, and read as them from the list's tag", () => {
    expect(officerRolesForTag(repeatListTag({ ...section, posts: [...OFFICER_POSTS] })!)).toEqual(Object.values(OfficerRole));
    expect(OFFICER_POSTS.map(postLabel)).toEqual(expect.arrayContaining(["Managing director", "Secretary", "CEO"]));
  });

  it("give a list a name a live document can store, another for other posts", () => {
    const names = [null, ["secretary" as const], ["secretary" as const, "ceo" as const], ["managing-director" as const]].map((posts) => liveListName({ ...section, posts })!);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) {
      expect(personListSchema.safeParse(name).success, name).toBe(true);
      expect(listRepeat(name)).toBe("officers");
    }
  });
});
