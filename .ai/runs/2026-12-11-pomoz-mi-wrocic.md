# Pomóż mi wrócić — task-manager-notion-frontend

Source doc: .ai/specs/2026-12-11-pomoz-mi-wrocic.md
Status: complete
Claim-Run: b334951b-0593-475d-95b4-8a7628c9a7a5
Engine: om-auto-create-pr (steps: 12, --loop: no)

## Goal
Implement task resumption with private user OpenAI key, saved sourced summaries and transactional invalidation.

## Scope
Cross-repository backend and frontend changes per Source doc. No deployment, no automatic merge, no real user key required for tests. Companion PR is tracked separately. P1.1–P3.2 are shared backend deliverables; their commit references below belong to that companion repository.

## Risks
100% full-source coverage required. Mongo replica set required for transaction paths. Manual model-quality pilot requires user data/key and is an enablement gate, not permission to contact OpenAI in tests.

## Progress

PR: #4
Claim-Lock-SHA: 813e9e0b9edd5fc1ebd6719958aa39318d3c0b54
Claim-Comment: 7626629360
Companion PR: https://github.com/MichalZmu/task-manager-notion/pull/2

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase P1: Bezpieczna podstawa OFF

- [x] P1.1 Characterize existing journal and Habitica settings — 229440b
- [x] P1.2 Models, transactions, indexes and configuration — ecd5c16
- [x] P1.3 Encrypted user credentials and settings endpoints — 538218b

### Phase P2: Kontekst i ochrona danych

- [x] P2.1 Transactional journal and Habitica invalidation — a91866f
- [x] P2.2 Detailed Habitica context and source entry — b83799d
- [x] P2.3 Saved result reads, deletion and freshness — 21eac48

### Phase P3: Generowanie i UI

- [x] P3.1 OpenAI adapter and claim/finalize — 64639a9
- [x] P3.2 Concurrency and failure integration coverage — c3ff65c
- [x] P3.3 Settings, journal UI and static demo — 7ab5d4f

### Phase P4: Dostarczenie

- [x] P4.1 Full validation and companion E2E
- [x] P4.2 Operator docs and quality pilot handoff
- [x] P4.3 Archive capability Delta

## Delivery evidence

Full configured validation passed in both repositories; all-source unit coverage is 100% in all four metrics. The real API + isolated MongoDB replica set browser scenario passed (`test-results/e2e/result.json`), including key settings, explicit generation, reload, sources, mobile layout and confirmed deletion. Standalone demo passed (`test-results/demo/result.json`) with external API traffic blocked. The local E2E used `--memory`; CI uses its normal Docker environment. Real-model quality pilot is NOT performed; operator handoff is documented and generation remains OFF.

Capability archive and operator runbook are included. Review/evidence publication and final hosted CI confirmation follow.

Implementation is complete. Draft PR and needs-qa remain by operator preference; independent maintainer review, human QA and the real-model pilot are not granted by this run. Hosted CI and read-only visual evidence are reported on the PR.
