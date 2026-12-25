import type { TemplateSwitchPlan } from "@/lib/templates/switch/template-switch-types";

// The title, the explanation and the toast of the switch dialog. moves: whether presets and automation steps change template.
export function switchWords({ kind, name, otherName }: Pick<TemplateSwitchPlan, "kind" | "name" | "otherName">): { title: string; text: string; done: string; moves: boolean } {
  const made = " Documents already made or started stay as they are.";
  switch (kind) {
    case "use":
      return { title: "Use “" + name + "”?", text: "It takes the place of the Word template “" + otherName + "”, which is turned off, not deleted. You can go back to it at any time." + made, done: "Switched. The Word template is off and can be brought back.", moves: true };
    case "replace":
      return { title: "Use “" + name + "”?", text: "It takes the place of “" + otherName + "”, another version of the same Word template, which is turned off, not deleted." + made, done: "Switched. The other version is off.", moves: true };
    case "back":
      return { title: "Go back to “" + name + "”?", text: "The Word template is turned on again and “" + otherName + "” is turned off. Nothing in either of them changes." + made, done: "The Word template is in use again.", moves: true };
    case "on":
      return { title: "Turn on “" + name + "”?", text: "It can then be picked for new documents.", done: "Turned on.", moves: false };
    case "off":
      return { title: "Turn off “" + name + "”?", text: "It can't be picked for new documents until it is turned on again." + made, done: "Turned off.", moves: false };
  }
}
