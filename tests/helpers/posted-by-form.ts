// What a browser would post for a form as it was first drawn, read from its HTML: text boxes and hidden fields with their value, ticked boxes, and for a
// select the chosen option or, when none is chosen, the first one, which is how a browser fills a box whose stored value is not in the list.
export function postedByForm(html: string): FormData {
  const data = new FormData();
  const plain = (text: string) => text.replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
  const attribute = (tag: string, name: string) => {
    const found = new RegExp("\\s" + name + '="([^"]*)"').exec(tag)?.[1];
    return found === undefined ? null : plain(found);
  };
  for (const [tag] of html.matchAll(/<input[^>]*>/g)) {
    const name = attribute(tag, "name");
    if (name === null) continue;
    if (attribute(tag, "type") === "checkbox" && attribute(tag, "checked") === null) continue;
    data.append(name, attribute(tag, "value") ?? (attribute(tag, "type") === "checkbox" ? "on" : ""));
  }
  for (const [, tag, inside] of html.matchAll(/(<select[^>]*>)(.*?)<\/select>/gs)) {
    const name = attribute(tag!, "name");
    const options = [...inside!.matchAll(/<option[^>]*>/g)].map(([option]) => option);
    const chosen = options.find((option) => attribute(option, "selected") !== null) ?? options[0];
    if (name !== null && chosen) data.append(name, attribute(chosen, "value") ?? "");
  }
  return data;
}
