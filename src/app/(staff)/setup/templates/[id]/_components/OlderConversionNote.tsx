import type { ReactNode } from "react";
import Link from "next/link";
import type { OlderConversionWay } from "@/server/templates/convert-word/read-older-conversion";

export interface OlderConversionNoteProps {
  way: OlderConversionWay;
  /** The button that closes the note, for a template that was corrected by hand. */
  close?: ReactNode;
}

const HAND = "What was changed here by hand does not come along.";

// Says that a template was made from its Word file before Oakportal carried over the look of dates and names, and what can be done now. A template in use is never made anew by itself, so somebody has to know.
export function OlderConversionNote({ way, close }: OlderConversionNoteProps) {
  return (
    <div className="li boxed" role="status">
      <span className="a">
        <b>Made from Word before Oakportal read a Word file as well as it does now</b>
        <span>
          The space between paragraphs, the lines under headings and the capitals of names did not come along, and a date may print in another way.{" "}
          {way.kind === "newer" ? (
            <>
              A newer version is already made: <Link href={"/setup/templates/" + way.id}>{way.name}</Link>. {way.isActive ? "It is the one in use." : "Check it, and choose Use this one there."} {HAND}
            </>
          ) : way.kind === "word" ? (
            <>
              <Link href={"/setup/templates/" + way.id + "/convert"}>Make a new version from the Word template</Link>, check it, and choose Use this one. {HAND}
            </>
          ) : way.kind === "bin" ? (
            <>
              The Word template is in the recycle bin. {way.mayRestore ? <><Link href="/setup/bin">Restore it from the recycle bin</Link>, then make a new version from it.</> : "Ask somebody who may restore templates to put it back, then make a new version from it."}
            </>
          ) : (
            "The Word template is not there any more, so correct them here by hand."
          )}
        </span>
      </span>
      {close}
    </div>
  );
}
