import { ListRow, Pill } from "@/components/ui";
import type { TemplateSwitchPlan } from "@/lib/templates/switch/template-switch-types";
import { switchWords } from "../_lib/switch-words";

// What uses the template: the presets and automation steps that move with a switch, or that a plain turn on or off touches. What an
// automation would still need stands under it.
export function SwitchUsers({ plan }: { plan: TemplateSwitchPlan }) {
  const { moves } = switchWords(plan);
  const none = plan.presets.length + plan.automations.length === 0;
  return (
    <section>
      <h3>{moves ? "What moves" : "What uses it"}</h3>
      {none ? <p className="mut">{moves ? "Nothing: no preset or automation uses the other template." : "No preset or automation uses it."}</p> : null}
      <div className="list">
        {plan.presets.map((name) => (
          <ListRow key={name} title={name} subtitle={plan.kind === "off" ? "Preset. It leaves this template out while it is off." : "Preset"} />
        ))}
        {plan.automations.map((one, index) => (
          <ListRow
            key={one.id + index}
            title={one.name ?? "An automation you can't open"}
            subtitle={one.problems.length > 0 ? one.problems.join(" ") : plan.kind === "off" && one.on ? "Automation. Its document step stops while this template is off." : "Automation"}
            right={<Pill tone={one.on ? "green" : "grey"}>{one.on ? "On" : "Not on"}</Pill>}
          />
        ))}
        {plan.runs > 0 ? <ListRow title={plan.runs === 1 ? "1 automation run under way" : plan.runs + " automation runs under way"} subtitle="A run keeps the template it started with. One that has not made its document yet will stop and ask for attention." /> : null}
      </div>
    </section>
  );
}
