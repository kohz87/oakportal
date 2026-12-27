import { personRule } from "@/lib/templates/repeats/person-rule";
import type { SectionAttrs } from "../oak-node-schemas";
import type { SectionNode } from "../sectioned-doc-schema";
import { groupAttrs } from "./group-attrs";
import { ownRule } from "./own-rule";
import { splitRepeated } from "./split-repeated";

// A section of the list with other settings (now, as group-attrs.ts gives them). For whom it prints belongs to the part under its heading, all else to the heading. One that starts to repeat keeps its
// heading apart, to print once; one that prints once again is one text.
export function setGroupAttrs(nodes: readonly [SectionNode, ...SectionNode[]], now: SectionAttrs): SectionNode[] {
  const [head, ...parts] = nodes;
  const was = groupAttrs([head.attrs, ...parts.map(({ attrs }) => attrs)]);
  const { repeat, posts, partOf: _part, ...own } = now;
  void _part;
  const list = { repeat, ...(posts ? { posts } : {}) };
  if (parts.length === 0) {
    const next: SectionNode = { ...head, attrs: { ...own, ...list, id: head.attrs.id } };
    return was.numbered && was.repeat ? [next] : splitRepeated(next);
  }
  const forWhom = personRule(now);
  // The rule of the heading, which a rule about each person hid from whoever chose.
  const rule = now.use === "required" ? null : forWhom || (personRule(was) && now.rule === null) ? head.attrs.rule : now.rule;
  const isOne = (one: SectionNode) => ownRule(one.attrs) === null;
  const all = (some: readonly SectionNode[]) => some.flatMap(({ content }) => content ?? []);
  if (repeat === "resolutions") return [{ ...head, attrs: { ...own, ...list, rule, id: head.attrs.id }, content: all(nodes) }];
  const top: SectionNode = { ...head, attrs: { ...own, rule, repeat: null, id: head.attrs.id } };
  const follow = (one: SectionNode): SectionNode => ({ ...one, attrs: { ...one.attrs, title: one.attrs.title === head.attrs.title ? now.title : one.attrs.title, ...(isOne(one) ? { use: now.use } : {}) } });
  const plain = ({ posts: _posts, ...attrs }: SectionAttrs) => (void _posts, attrs);
  if (repeat === null) {
    const once = parts.map((one): SectionNode => ({ ...one, attrs: { ...plain(follow(one).attrs), repeat: null, rule: ownRule(one.attrs) } }));
    const first = once.findIndex((one) => !isOne(one));
    const joined = first < 0 ? once : once.slice(0, first);
    return [{ ...top, content: [...(top.content ?? []), ...all(joined)] }, ...once.slice(joined.length)];
  }
  const listed = parts.some(({ attrs }) => attrs.repeat !== null) ? parts.filter(({ attrs }) => attrs.repeat !== null) : parts.slice(0, 1);
  return [top, ...parts.map((one): SectionNode => (listed.includes(one) ? { ...one, attrs: { ...plain(follow(one).attrs), ...list, rule: ownRule(one.attrs) ?? forWhom } } : follow(one)))];
}
