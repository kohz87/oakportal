type List<F> = { fields: F[]; usedBy: { templateId: string; fields: F[] }[] };

// The lists of people of a batch as one template has them: with the questions it asks itself. The documents of a batch share a list ("Directors"), but not what is asked about the people in it. A list the
// template does not use stays, as somebody may add a section for it, and asks nothing.
export function listsOfTemplate<F, L extends List<F>>(lists: readonly (L & List<F>)[], templateId: string): L[] {
  return lists.map((list) => {
    const usedBy = list.usedBy.filter((use) => use.templateId === templateId);
    return { ...list, usedBy, fields: usedBy.flatMap(({ fields }) => fields) };
  });
}
