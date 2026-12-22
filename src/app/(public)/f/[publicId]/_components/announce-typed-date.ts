import { announceDatePick } from "@/components/ui/announce-date-pick";

// Tells the page's rules and date bounds that a date box changed, once the box has drawn its new value. The house date box keeps what
// it posts in a hidden field that is only updated after the typing event has already gone round the form, so a listener that read it
// straight away would see the answer before. The event is sent from that hidden field, a tick later.
export function announceTypedDate(boxId: string): void {
  const box = document.getElementById(boxId)?.closest(".date-input") ?? null;
  announceDatePick(box?.querySelector('input[type="hidden"]') ?? null, box ?? document);
}
