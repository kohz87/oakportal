// The part of a scoped transaction client that sets question positions.
export interface FieldPositionWriter {
  formField: {
    updateMany(args: { where: { id: string; formId: string }; data: { position: number } }): PromiseLike<unknown>;
  };
}

// Sets position = 1, 2, 3 ... in the order of the ids given. Only fields of this form are touched.
export async function writeFieldPositions(db: FieldPositionWriter, formId: string, fieldIds: readonly string[]): Promise<void> {
  for (let index = 0; index < fieldIds.length; index++) {
    await db.formField.updateMany({ where: { id: fieldIds[index]!, formId }, data: { position: index + 1 } });
  }
}
