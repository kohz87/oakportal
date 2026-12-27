import { pickRecordKey } from "@/lib/templates/party/pick-record-key";
import { personRecordKey } from "./person-record-key";

// The picks of a list as somebody ordered its people (order: record keys). Whoever is not in the order, having joined since, stands behind the others.
export function inPeopleOrder(picks: readonly string[], order: readonly string[]): string[] {
  const placeOf = (pick: string) => {
    const at = order.indexOf(personRecordKey(pickRecordKey(pick)));
    return at === -1 ? order.length : at;
  };
  return [...picks].sort((a, b) => placeOf(a) - placeOf(b));
}
