"use client";

import { useCallback, useState } from "react";
import { Button, Dialog, EmptyState } from "@/components/ui";
import type { VariantRuleLinkDto } from "@/server/catalog/to-variant-rule-link-dto";
import { describeRuleDefaults } from "../_lib/describe-rule-defaults";
import type { AttachableRule } from "../_lib/list-attachable-rules";
import { AttachRuleForm } from "./AttachRuleForm";
import { DetachRuleButton } from "./DetachRuleButton";

export interface VariantRulesDialogProps {
  variantId: string;
  variantName: string;
  links: readonly VariantRuleLinkDto[];
  rules: readonly AttachableRule[];
}

// The deadline rules of one variant, with their parameter defaults; attach and detach from here.
export function VariantRulesDialog({ variantId, variantName, links, rules }: VariantRulesDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const attached = new Set(links.map((link) => link.ruleId));
  const available = rules.filter((rule) => !attached.has(rule.id));
  const title = "Deadline rules for " + variantName;
  return (
    <>
      <Button size="sm" icon="link" onClick={() => setOpen(true)}>
        Deadline rules ({links.length})
      </Button>
      <Dialog open={open} onClose={close} label={title}>
        <h2>Deadline rules</h2>
        <p className="foot-note">{variantName}. Each rule starts with these defaults when a client service uses this variant.</p>
        <div className="list">
          {links.length === 0 ? (
            <EmptyState title="No deadline rules attached" description="Attach a rule below." />
          ) : (
            links.map((link) => (
              <div className="li svc-row" key={link.ruleId}>
                <span className="a">
                  <b>{(link.ruleCode ?? "") + (link.ruleName ? " · " + link.ruleName : "")}</b>
                  <span>{describeRuleDefaults(link.parameterDefaults, link.enabledByDefault)}</span>
                </span>
                <DetachRuleButton variantId={variantId} ruleId={link.ruleId} />
              </div>
            ))
          )}
        </div>
        <AttachRuleForm variantId={variantId} rules={available} />
        <div className="svc-actions">
          <Button onClick={close}>Close</Button>
        </div>
      </Dialog>
    </>
  );
}
