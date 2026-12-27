// What the last step says of an envelope that has nothing to fix: ready, or that it can go but something is worth a look first. The one answer, so that "Ready to send" never stands above a warning.
export function sendVerdict({ checked, toCheck, mailOff = false }: { checked: boolean; toCheck: number; mailOff?: boolean }): { text: string; isReady: boolean } {
  if (!checked) return { text: "Checking the envelope...", isReady: true };
  const signed = "Every signer has a signature in each document they sign.";
  return toCheck === 0 ? { text: (mailOff ? "Ready. " : "Ready to send. ") + signed, isReady: true } : { text: signed + " It can go, but look at what is below first.", isReady: false };
}
