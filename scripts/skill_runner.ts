import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
