export function problemsFor(info) {
  const problems = [];
  if (info.scrollWidth > info.clientWidth + 1) {
    problems.push("sideways scroll: scrollWidth " + info.scrollWidth + " > clientWidth " + info.clientWidth);
  }
  if (info.h1Count === 0) problems.push("no h1");
  for (const s of info.squashed) problems.push("squashed: " + s);
  for (const s of info.scrollers) problems.push("element scrolls on its own: " + s);
  return problems;
}
