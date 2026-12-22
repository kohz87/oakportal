// A submit that would be accepted, stopped before anything is stored because a company name has not been seen checked yet.
export class NameCheckHoldError extends Error {
  constructor() {
    super("A company name has not been checked yet.");
  }
}
