// Thrown inside the filing transaction when this run no longer holds the envelope's completion claim: the transaction rolls back.
export class LostCompletionClaim extends Error {}
