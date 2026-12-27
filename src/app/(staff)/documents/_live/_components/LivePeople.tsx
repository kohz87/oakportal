import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import type { Party } from "@/lib/templates/party/party-types";
import { ToggleRow } from "../../esigning/new/_components/ToggleRow";
import { livePeopleLists } from "../_lib/live-people-lists";
import { printedPersonDetails } from "../_lib/printed-person-details";
import { AddedPersonDetails } from "./AddedPersonDetails";
import { AddPerson } from "./AddPerson";

export interface LivePeopleProps {
  state: LiveState;
  /** Whom the company lists today for each list, by the list's name. */
  offered: Readonly<Record<string, readonly Party[]>>;
  /** Everybody on the company's record, whatever their posts. */
  everyone: readonly Party[];
  /** Its only resolution is the blank one in the text, which is no list. */
  withoutResolutions?: boolean;
  /** The person being read from the records, during which the switches wait. */
  busy: string | null;
  onPerson: (list: string, key: string, name: string, on: boolean) => void;
  /** Somebody added by hand, before they are put in the list. */
  onAdded?: (party: Party) => void;
  /** A detail typed for an entry of a list. */
  onDetail: (list: string, key: string, name: string, value: string) => void;
  /** What a listed person is asked besides, under their switch. */
  asked?: (list: string, key: string) => ReactNode;
  /** What else stands under a list. */
  under?: (list: string) => ReactNode;
}

// Who the repeated sections of a document print for: a switch for each person, and Add person for anybody else. Switched off, their text is kept for later. A document that
// repeats for nobody has no card.
export function LivePeople({ state, offered, everyone, withoutResolutions = false, busy, onPerson, onAdded, onDetail, asked, under }: LivePeopleProps) {
  return livePeopleLists(state, offered, everyone).filter(({ repeat }) => !(withoutResolutions && repeat === "resolutions")).map(({ list, repeat, title, subtitle, posts, rows }) => {
    const printed = printedPersonDetails(state, list);
    const roles = [...new Set([...posts, ...[...(offered[list] ?? []), ...everyone].flatMap((party) => party.roles)])];
    return (
      <Card key={list} title={title} subtitle={subtitle}>
        <div className="live-switches live-people">
          {rows.length === 0 ? <p className="sub">Nobody yet.</p> : null}
          {rows.map(({ key, name, note, on, added }) => {
            const entries = (state.people[list] ?? []).filter((one) => personRecordKey(one.key) === key);
            return (
              <div key={key} className="live-switch" data-person={key}>
                <ToggleRow label={name} detail={note || undefined} checked={on} disabled={busy !== null} onChange={(next) => onPerson(list, key, name, next)} />
                {added && entries[0] ? <AddedPersonDetails list={list} person={entries[0]} printed={printed} roles={roles} made={state.itemFields} onDetail={(detail, value) => entries.forEach((one) => onDetail(list, one.key, detail, value))} /> : null}
                {on ? asked?.(list, key) : null}
              </div>
            );
          })}
          {repeat === "resolutions" ? null : (
            <AddPerson
              title={title}
              name={"live-" + list}
              others={everyone.filter((party) => !rows.some((row) => row.key === party.key))}
              chosenKeys={rows.filter((row) => row.on).map((row) => row.key)}
              disabled={busy !== null}
              onAdd={(party) => {
                onAdded?.(party);
                onPerson(list, party.key, party.name, true);
              }}
            />
          )}
          {under?.(list)}
        </div>
      </Card>
    );
  });
}
