#!/usr/bin/env python3
"""Python runner and input validator for llm-classification-triage-pipelines."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
  "id": "196",
  "slug": "llm-classification-triage-pipelines",
  "title": "High-Accuracy Ticket Classification and Routing Pipelines",
  "description": "Builds high-precision, low-cost LLM classification and triage pipelines with mutually exclusive label taxonomies, confidence calibration, deterministic fallback rules, and confusion-matrix tuning.",
  "category": "AI, LLM & Agent Engineering",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Label Taxonomy",
      "detail": "Exact category IDs, definitions, inclusion/exclusion rules, and priority levels."
    },
    {
      "field": "Labeled Gold Sample",
      "detail": "100 to 500 historical items labeled by domain experts (including rare classes)."
    },
    {
      "field": "Cost & Latency SLA",
      "detail": "Throughput (items/sec), latency target, and cost ceiling per 1,000 items."
    },
    {
      "field": "Escalation Rules",
      "detail": "Cost of false negatives (for example, missed urgent security/billing issue)."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Audit and Tighten the Label Taxonomy",
      "actions": [
        "Write a 1-to-2 sentence definition and 2 boundary examples ('belongs here vs. belongs in X') for every label.",
        "Merge overlapping labels that human annotators themselves confuse."
      ]
    },
    {
      "stepTitle": "Design Structured Classification Prompt",
      "actions": [
        "Bind a strict JSON Schema `{ \"evidence\": string, \"primary_label\": enum, \"secondary_labels\": enum[], \"confidence\": \"high\"|\"medium\"|\"low\" }`.",
        "Place `evidence` before `primary_label` so the model grounds its decision in text spans."
      ]
    },
    {
      "stepTitle": "Add Fast Deterministic Pre-Filters",
      "actions": [
        "Route obvious deterministic patterns (auto-replies, bounce notifications, exact VIP domain rules) before calling the LLM.",
        "Strip long email signature chains and quoted reply noise to cut input tokens and distraction."
      ]
    },
    {
      "stepTitle": "Evaluate Confusion Matrix and Tune Boundaries",
      "actions": [
        "Compute macro-F1, per-class precision/recall, and the full confusion matrix on the gold test set.",
        "Add targeted contrastive few-shot examples specifically for the top 2 confused label pairs."
      ]
    },
    {
      "stepTitle": "Configure Confidence-Based Routing Escalation",
      "actions": [
        "Route `low` confidence or `needs_triage` predictions to a human triage queue or a stronger Tier-2 model.",
        "Monitor label distribution drift weekly in production."
      ]
    }
  ],
  "rules": [
    "Taxonomy Clarity Rule: If two human experts disagree on > 15% of labels for a category pair, refine or merge the taxonomy before tuning prompts.",
    "Macro-F1 Priority: Track `Macro-F1` alongside weighted accuracy so rare critical classes (such as `security_incident`) are not masked by high-volume classes.",
    "Strict Enum Rule: Use JSON Schema `enum` constraints so the model can never invent an unrecognized queue name."
  ],
  "pitfalls": [
    "Passing a flat list of 30 label names with no definitions or boundary examples.",
    "Evaluating only overall accuracy when 80% of tickets belong to a single class.",
    "Sending raw 5,000-token email reply threads without stripping quoted history and signatures."
  ],
  "checklist": [
    "Documented label taxonomy with inclusion/exclusion boundary rules.",
    "Preprocessing normalizer (signature/quote stripping + deterministic pre-filters).",
    "Strict-enum structured classifier with confidence escalation.",
    "Per-class precision/recall and confusion-matrix evaluation report."
  ]
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def export_markdown_report(payload: Dict[str, Any], out_path: Path) -> None:
    """Write a complete Markdown audit and checklist report to disk."""
    validation = validate_payload(payload)
    sections = [
        render_runbook(payload),
        "",
        "## Readiness Assessment",
        f"- Ready: {validation['ready']}",
        f"- Readiness Score: {validation['readinessPercent']}%",
        f"- Missing Fields: {', '.join(validation['missingFields']) or 'None'}",
        "",
        "## Key Rules & Guardrails",
    ]
    for rule in SKILL_SPEC["rules"]:
        sections.append(f"- {rule}")
    sections.append("")
    sections.append("## Common Pitfalls")
    for pitfall in SKILL_SPEC["pitfalls"]:
        sections.append(f"- {pitfall}")
    out_path.write_text("\n".join(sections) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
