// Fills the hidden page fields a browser sends with Continue or Back.
export function page(data: FormData, pageKey: string, keys: string[], draft: string | null, go = "next") {
  data.set("scope", "page");
  data.set("page", pageKey);
  data.set("pageKeys", keys.join(","));
  data.set("go", go);
  if (draft) data.set("draft", draft);
}
