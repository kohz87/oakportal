import { joinNames } from "@/lib/labels/join-names";

// Somebody an agreement names who can't be chosen any more (list-gone-people.ts). id: as the agreement keeps them (agreement-person-key.ts).
export type GonePerson = { id: string; name: string };

// Says so in plain words: "ZZ Tan is not in the contacts any more. ZZ Lim and ZZ Ong are not in office any more." Empty when nobody is gone.
export function gonePeopleText(gone: readonly GonePerson[]): string {
  const say = (people: readonly GonePerson[], where: string) => {
    const names = [...new Set(people.map(({ name }) => name))];
    return names.length > 0 ? [joinNames(names) + (names.length === 1 ? " is" : " are") + " not " + where + " any more."] : [];
  };
  const isContact = ({ id }: GonePerson) => id.startsWith("contact:");
  return [...say(gone.filter(isContact), "in the contacts"), ...say(gone.filter((one) => !isContact(one)), "in office")].join(" ");
}
