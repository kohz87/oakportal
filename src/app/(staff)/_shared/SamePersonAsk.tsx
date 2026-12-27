"use client";

import type { SamePerson } from "@/server/companies/same-person/load-same-person";
import { SamePersonQuestions } from "./SamePersonQuestions";
import { useSamePerson } from "./use-same-person";

export interface SamePersonAskProps {
  companyId: string | null;
  /** Given by a page that read them already. */
  initial?: SamePerson;
  names?: readonly string[];
  isWithEarlier?: boolean;
  /** Somebody answered or took it back: the page reads its people again. */
  onChanged?: () => void;
}

// The questions "Same person?" of a company, for a page that only has to read its people again after an answer.
export function SamePersonAsk({ companyId, initial, names, isWithEarlier, onChanged }: SamePersonAskProps) {
  const same = useSamePerson(companyId, { initial, onJoined: onChanged, onUndone: onChanged });
  return <SamePersonQuestions same={same} names={names} isWithEarlier={isWithEarlier} />;
}
