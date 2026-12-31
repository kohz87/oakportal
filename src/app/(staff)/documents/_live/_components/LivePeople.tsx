import { Card } from "@/components/ui/Card";
import type { LivePeopleList } from "../_lib/live-people-lists";
import { PeopleList, type PeopleListProps } from "./PeopleList";

export interface LivePeopleProps extends Omit<PeopleListProps, "of" | "inSection"> {
  lists: readonly LivePeopleList[];
}

// Who the repeated sections of a document print for, a card for each list. A document that repeats for nobody has none.
export function LivePeople({ lists, ...props }: LivePeopleProps) {
  return lists.map((one) => (
    <Card key={one.list} title={one.title} subtitle={one.subtitle}>
      <PeopleList of={one} {...props} />
    </Card>
  ));
}
