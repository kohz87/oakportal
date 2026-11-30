// The Score CA file named in SCORE_CA_FILE could not be used. The message names the path but never any file content.
export class ScoreCaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScoreCaError";
  }
}
