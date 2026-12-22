// Literal SINGAPORE is ignored wherever it stands (start, middle or end). SG is not: it is only a terminal alias.
export function removeSingaporeWords(tokens: string[]): void {
  for (let index = tokens.length - 1; index >= 0; index -= 1) {
    if (tokens[index] === "SINGAPORE") tokens.splice(index, 1);
  }
}
