// What the fix-email dialog says before confirming: who is told, by which channel, and what happens to the old link.
// turnHeld: someone must sign before them. A signer not waiting with nobody ahead (everyone signs at once) has simply had no link.
export function fixEmailEffectText(name: string, deliveryMethod: string, waiting: boolean, turnHeld = true): string {
  if (!waiting) {
    if (!turnHeld) return "Their link has not been sent yet. Nothing is sent now.";
    return deliveryMethod === "EMAIL"
      ? "It is not " + name + "'s turn yet. Nothing is sent now; they are emailed their link when their turn comes."
      : "It is not " + name + "'s turn yet. Nothing is sent. Copy their link from the Signers list when their turn comes.";
  }
  return deliveryMethod === "EMAIL"
    ? "A link will be emailed to " + name + " at the address below. If you change the address, the old link stops working."
    : "No email is sent: copy " + name + "'s link and send it yourself. If you change the address, the old link stops working.";
}
