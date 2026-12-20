// Thrown when a run finds that it no longer owns the sync lock (another run took it over after a long silence). The run stops and
// writes nothing more, since the lock now belongs to someone else.
export class AcraLockLostError extends Error {
  constructor() {
    super("The ACRA sync lock was taken over by another run");
    this.name = "AcraLockLostError";
  }
}
