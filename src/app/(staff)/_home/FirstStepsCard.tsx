import Link from "next/link";
import { Icon, Pill } from "@/components/ui";
import type { FirstStep } from "@/server/home/first-step";

// The hero for a firm with no clients yet: where to start. Each step opens the screen that sets it up.
export function FirstStepsCard({ steps }: { steps: readonly FirstStep[] }) {
  return (
    <section className="hero-card home-hero-plain" aria-label="Start here">
      <div>
        <div className="home-hero-pillrow">
          <Pill tone="violet">Start here</Pill>
        </div>
        <h2 className="home-hero-title home-hero-title-plain">Welcome to Oakportal</h2>
        <p className="home-hero-context">Set up your firm, then add your first company.</p>
        <ul className="home-steps">
          {steps.map((step) => (
            <li key={step.href} className={step.done ? "home-step is-done" : "home-step"}>
              <Icon name={step.done ? "check" : "chevron"} size={16} />
              <Link href={step.href}>{step.label}</Link>
              <span className="home-step-hint">{step.done ? "Done" : step.hint}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
