#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
