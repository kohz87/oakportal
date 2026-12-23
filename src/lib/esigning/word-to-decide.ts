// What is said of a document of a Word file nobody has decided about. Where a Word file is signed is not known, so without a word from a person it could go out unsigned.
export function wordToDecide(name: string): string {
  return name + " is from a Word file, so its place to sign is not known here. Tick “Only to read” if nobody has to sign it, or place the signature in e-signing.";
}
