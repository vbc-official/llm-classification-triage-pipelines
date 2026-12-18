# High-Accuracy Ticket Classification and Routing Pipelines (Pipeline phân loại và điều phối Ticket độ chính xác cao)

> **Category / Danh mục:** AI, LLM & Agent Engineering | **Repository:** `vbc-official/llm-classification-triage-pipelines` | **License:** MIT

- **EN:** Builds high-precision, low-cost LLM classification and triage pipelines with mutually exclusive label taxonomies, confidence calibration, deterministic fallback rules, and confusion-matrix tuning.
- **VI:** **Pipeline phân loại và điều phối Ticket độ chính xác cao** - Xây dựng pipeline phân loại và phân luồng bằng LLM chính xác, chi phí thấp với bảng nhãn loại trừ lẫn nhau, hiệu chuẩn độ tin cậy, luật dự phòng tất định và tinh chỉnh ma trận nhầm lẫn.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **High-Accuracy Ticket Classification and Routing Pipelines** (**Pipeline phân loại và điều phối Ticket độ chính xác cao**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Routing support tickets, emails, leads, or moderation queues into queues, priorities, and escalation workflows.
- Improving accuracy on nuanced multi-label or intent-classification tasks where keyword rules fail.
- Replacing expensive frontier-model classifiers with a calibrated fast-tier classifier.

**Sample Prompts (EN / VI):**
- *"Use `llm-classification-triage-pipelines` to execute High-Accuracy Ticket Classification and Routing Pipelines for my current project."*
- *"Áp dụng skill `llm-classification-triage-pipelines` (Pipeline phân loại và điều phối Ticket độ chính xác cao) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for High-Accuracy Ticket Classification and Routing Pipelines."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Classification accuracy starts with a clean, mutually exclusive label taxonomy and crisp boundary definitions.
- Always include an explicit `other / needs_triage` fallback class so uncertain items are never forced into wrong queues.
- Use strict JSON Schema enums plus a brief `rationale` field before the `label` field for higher accuracy.
- Measure per-class precision/recall and inspect the confusion matrix rather than relying on overall accuracy alone.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Label Taxonomy** | Exact category IDs, definitions, inclusion/exclusion rules, and priority levels. |
| **Labeled Gold Sample** | 100 to 500 historical items labeled by domain experts (including rare classes). |
| **Cost & Latency SLA** | Throughput (items/sec), latency target, and cost ceiling per 1,000 items. |
| **Escalation Rules** | Cost of false negatives (for example, missed urgent security/billing issue). |

**Sample JSON Payload (`input.json`):**
```json
{
  "Label Taxonomy": "<Exact category IDs, definitions, inclusion/exclu>",
  "Labeled Gold Sample": "<100 to 500 historical items labeled by domain ex>",
  "Cost & Latency SLA": "<Throughput (items/sec), latency target, and cost>",
  "Escalation Rules": "<Cost of false negatives (for example, missed urg>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Audit and Tighten the Label Taxonomy
  - Write a 1-to-2 sentence definition and 2 boundary examples ('belongs here vs. belongs in X') for every label.
  - Merge overlapping labels that human annotators themselves confuse.

### Step 2: Design Structured Classification Prompt
  - Bind a strict JSON Schema `{ "evidence": string, "primary_label": enum, "secondary_labels": enum[], "confidence": "high"|"medium"|"low" }`.
  - Place `evidence` before `primary_label` so the model grounds its decision in text spans.

### Step 3: Add Fast Deterministic Pre-Filters
  - Route obvious deterministic patterns (auto-replies, bounce notifications, exact VIP domain rules) before calling the LLM.
  - Strip long email signature chains and quoted reply noise to cut input tokens and distraction.

### Step 4: Evaluate Confusion Matrix and Tune Boundaries
  - Compute macro-F1, per-class precision/recall, and the full confusion matrix on the gold test set.
  - Add targeted contrastive few-shot examples specifically for the top 2 confused label pairs.

### Step 5: Configure Confidence-Based Routing Escalation
  - Route `low` confidence or `needs_triage` predictions to a human triage queue or a stronger Tier-2 model.
  - Monitor label distribution drift weekly in production.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Taxonomy Clarity Rule: If two human experts disagree on > 15% of labels for a category pair, refine or merge the taxonomy before tuning prompts.
- Macro-F1 Priority: Track `Macro-F1` alongside weighted accuracy so rare critical classes (such as `security_incident`) are not masked by high-volume classes.
- Strict Enum Rule: Use JSON Schema `enum` constraints so the model can never invent an unrecognized queue name.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Passing a flat list of 30 label names with no definitions or boundary examples.
- [!] Evaluating only overall accuracy when 80% of tickets belong to a single class.
- [!] Sending raw 5,000-token email reply threads without stripping quoted history and signatures.

### Verification Checklist
- [ ] Documented label taxonomy with inclusion/exclusion boundary rules.
- [ ] Preprocessing normalizer (signature/quote stripping + deterministic pre-filters).
- [ ] Strict-enum structured classifier with confidence escalation.
- [ ] Per-class precision/recall and confusion-matrix evaluation report.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/llm-classification-triage-pipelines.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\llm-classification-triage-pipelines` (Windows) or `~/.gemini/config/plugins/llm-classification-triage-pipelines` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/llm-classification-triage-pipelines/` into `.agents/skills/llm-classification-triage-pipelines` or `.claude/skills/llm-classification-triage-pipelines`.

### Repository Layout / Cấu trúc tệp
```text
llm-classification-triage-pipelines/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/llm-classification-triage-pipelines/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
