import { joinNames } from "@/lib/labels/join-names";
import type { ReactNode } from "react";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { isBlankField } from "@/lib/live-doc/is-blank-field";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { isNewPerson } from "@/lib/templates/party/is-new-person";
import type { Party } from "@/lib/templates/party/party-types";
import type { LivePeopleList } from "../_lib/live-people-lists";
import { printedPersonDetails } from "../_lib/printed-person-details";
import { AddedPersonDetails } from "./AddedPersonDetails";
import { AddPerson } from "./AddPerson";
import { rowOfParty } from "../_lib/row-of-party";
import { PeopleRows } from "./PeopleRows";

export interface PeopleListProps {
  /** The list, with whoever is in it and whoever could be. */
  of: LivePeopleList;
  /** It stands under its section: no handles, for the menu of a person moves them. */
  inSection?: boolean;
  state: LiveState;
  /** Whom the company lists today for each list, by the list's name. */
  offered: Readonly<Record<string, readonly Party[]>>;
  /** Everybody on the company's record, whatever their posts. */
  everyone: readonly Party[] | null;
  /** The representatives with neither email nor phone number, where these print (unreachedPeople). */
  unreached?: readonly { list: string; key: string }[];
  /** The person being read from the records, during which the switches wait. */
  busy: string | null;
  onPerson: (list: string, key: string, name: string, on: boolean, chosen?: boolean) => void;
  /** order: everybody of the list (peopleOrder), also whoever is switched off. */
  onOrder: (list: string, order: string[]) => void;
  /** Somebody added by hand, before they are put in the list. */
  onAdded?: (party: Party) => void;
  /** A detail typed for an entry of a list. */
  onDetail: (list: string, key: string, name: string, value: string) => void;
  /** What a listed person is asked besides, under their switch. */
  asked?: (list: string, key: string) => ReactNode;
  /** What else stands under a list. */
  under?: (list: string) => ReactNode;
}

// One list of people a document prints for: a switch for each person, in the order they print, and Add person for anybody else. Switched off, their text is kept for later.
export function PeopleList({ of: { list, repeat, title, posts, rows, joined }, inSection = false, state, offered, everyone: known, unreached: nobodyReaches = [], busy, onPerson, onOrder, onAdded, onDetail, asked, under }: PeopleListProps) {
  const everyone = known ?? [];
  const rowOf = (party: Party) => rowOfParty(party, rows, [...(state.people[list] ?? []), ...(state.removedPeople[list] ?? [])], everyone);
  const printed = printedPersonDetails(state, list);
  const isAgreement = isAgreementRepeat(listRepeat(list));
  const roles = [...new Set([...posts, ...[...(offered[list] ?? []), ...everyone].flatMap((party) => party.roles)])];
  return (
    <div className="live-switches live-people" data-live-list={list}>
      {rows.length === 0 ? <p className="sub">Nobody yet.</p> : null}
      {rows.length > 0 ? (
        <PeopleRows
          rows={rows}
          inSection={inSection}
          disabled={busy !== null}
          onSwitch={(row, on) => onPerson(list, row.key, row.name, on)}
          onOrder={repeat === "resolutions" ? undefined : (keys) => onOrder(list, keys)}
          under={({ key, on, added }) => {
            const entries = (state.people[list] ?? []).filter((one) => personRecordKey(one.key) === key);
            const unreached = nobodyReaches.some((one) => one.list === list && personRecordKey(one.key) === key);
            return (
              <>
                {added && entries[0] ? <AddedPersonDetails list={list} person={entries[0]} printed={isNewPerson(key) ? ["name", ...printed] : printed} missing={isAgreement ? (name) => isBlankField(state, { key: name, person: { list, key: entries[0]!.key } }) || (unreached && (name === "email" || name === "phone")) : undefined} hint={unreached ? "No email or phone number yet. The letter can go without, and then prints none." : undefined} roles={roles} made={state.itemFields} onDetail={(detail, value) => entries.forEach((one) => onDetail(list, one.key, detail, value))} /> : null}
                {on ? asked?.(list, key) : null}
              </>
            );
          }}
        />
      ) : null}
      {joined.length > 0 ? <p className="sub">{joinNames(joined) + " joined after the order was set, so " + (joined.length === 1 ? "is" : "are") + " last."}</p> : null}
      {repeat === "resolutions" ? null : (
        <AddPerson
          title={title}
          name={"live-" + list}
          others={everyone.filter((party) => !rowOf(party))}
          isListed={(party) => rowOf(party)?.on === true}
          canType={isAgreement}
          chosenKeys={rows.filter((row) => row.on).map((row) => row.key)}
          disabled={busy !== null}
          onAdd={(party) => {
            onAdded?.(party);
            // Whoever is switched off in the list comes back in their place.
            onPerson(list, rowOf(party)?.key ?? party.key, party.name, true, party.sources.includes("contacts"));
          }}
        />
      )}
      {under?.(list)}
    </div>
  );
}
