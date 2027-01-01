// The run is no longer ours: it was ended meanwhile, so nothing more may be written to it.
export class RunTakenError extends Error {
  constructor() {
    super("The screening run was ended meanwhile.");
    this.name = "RunTakenError";
  }
}
