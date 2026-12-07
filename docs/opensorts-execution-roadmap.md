# OpenSorts execution roadmap

OpenSorts helps people find open-source projects by what they want to make. Where a project supports it, they can change something, see the result, undo it, and keep a working copy. The catalog can be broad while the set of projects ready to remix grows one verified project at a time.

## Current baseline

The private demo has GitHub and GitLab discovery, reviewed starting points, source inspection, saved projects, and an idea workspace. D1 is provisioned for discovery caching and request budgets. The LED simulator proves the edit, preview, Undo, save, reopen, and offline export workflow using OpenSorts-owned code. WLED can be attached as a reference. It is not the code running in the simulator.

The next milestone is **one real third-party browser project in a different category**, with a meaningful edit and a working export containing the permitted upstream material. Keep the first milestone at zero new spend. An inference model, paid sandbox, and external tester cohort are not prerequisites. The owner will use the private demo personally, supplemented by simulations.

## Who does what

These are the owner's preferred assignments. Use the named tool when it is available and appropriate to the task. Verify plan access, cost, and model availability before relying on them. A preferred tool does not itself authorize a subscription, a production action, or an additional agent run.

| Work | Primary |
| --- | --- |
| Market and competitor research | Gemini Deep Research (Neon) |
| Live trends and social sentiment | Grok, using web and X search |
| Video and motion graphics | Google Flow (Omni Flash) |
| Architecture and system design | Gemini Neon, with whole-repo context |
| Product strategy and planning | ChatGPT Sol in chat |
| Full-stack, multi-file implementation | Codex 6.2 Sol, medium to high effort as appropriate |
| Code review and debugging | Claude Sonnet 5.5 |
| UI, UX, and interface design | Gemini Neon and Nano Banana |
| Web development and animation | Gemini Neon in Antigravity |
| Images and logos | ChatGPT Images |
| Writing and content | Claude Sonnet 5.5 |
| Defensive security review and patching on authorized systems | Gemini Neon and Codex |

For the first remix, **Claude provides independent direction and later reviews the implementation. Gemini reviews independently, then owns the agreed architecture and the frontend. Codex owns backend functionality, integration checks, and the private release.** Use the other tools only when a deliverable calls for them.

## Phase 1 · Choose the first real remix

| Owner | Deliverable |
| --- | --- |
| Claude | Read the [Claude strategy brief](../claude-reviews/to-claude/opensorts-first-real-remix-strategy.md). Return a ranked proposal with one candidate, one fallback, a zero-cost implementation sequence, and acceptance criteria. Save the review under `claude-reviews/from-claude/`. |
| Gemini | Independently check a candidate and fallback. Confirm an immutable revision, license and notices, bundled assets and dependencies, a meaningful change, an isolated preview approach, and what the offline export will contain. Return findings via Herdr. Keep the Claude and Gemini reviews independent until both are collected. |
| Codex + owner | Reconcile disagreements against repo evidence. Select one candidate and write a short decision record with the source revision, allowed edit, retained obligations, out-of-scope items, and the UI/backend contract. |

**Exit gate:** We can identify exactly which real upstream code or assets will ship, why their reuse is permitted, how the chosen edit changes the project, and how to reproduce the export. Unknown or incompatible rights, an unreliable offline build, or a runtime requiring unrestricted network access sends us to the fallback. Do not assume a project is reusable merely because it is publicly visible.

## Phase 2 · Build the first end-to-end slice

| Owner | Deliverable |
| --- | --- |
| Gemini | Define the architecture and interfaces with Codex before editing. Implement the discovery entry point, **Make it yours**, plain-language edit controls, preview, Undo, save/reopen, and export UI for the reviewed project. Label unsupported projects clearly and preserve the existing browse and library flows. |
| Codex | Implement the reviewed project registry and pinned artifact retrieval, validation of permitted changes, deterministic patch or configuration processing, and a reproducible export with license notices and provenance. Enforce the preview boundary and prevent access to workspace data, credentials, or unexpected networks. Keep generic execution out of the app. |
| Claude | Review the integrated change for license and attribution accuracy, edge cases, unsafe rendering, regressions, and gaps in test coverage. |

Agree on a written contract before parallel edits. At minimum specify the project identity and revision, capability/readiness, allowed parameters, preview inputs, save schema, export format and provenance, and user-facing failure behavior. Use explicit file ownership. Keep shared files on one side or make their edits sequential. Reuse existing behavior where practical without silently migrating or overwriting LED saves.

**Exit gate:** Start from discovery, open a reviewed project, change behavior with a supported edit, see it in the preview, undo exactly, save and reload, and open the exported result offline. A repeat build should match the same pinned source plus validated changes. Verify that the original LED flow still works.

## Phase 3 · Test and release the private pilot

1. Run the app's tests, TypeScript checks, and production build. Add focused regression tests for source pinning, parameter validation, attribution, exports, and rejected inputs.
2. Exercise the normal journey in a browser, plus incompatible projects, invalid edits, rate limits, duplicate save names, reopen after reload, and reduced-motion and keyboard paths where applicable. Verify the preview cannot read workspace data and makes no unexpected requests. Keep security testing defensive and confined to the authorized app.
3. Record simulated results separately from human feedback. Verify asset delivery and access controls after private deployment. The owner tests the signed-in hosted path and opens the exported artifact offline. No external invitations are part of this rollout.
4. Record any failures, fix them, and rerun the affected checks. Note whether a result was observed locally, in production smoke checks, or in the signed-in hosted walkthrough.

**Release gate:** The owner can complete one real remix without development tools, Undo restores the previous result, saved copies reopen, the offline export works with attribution, and unsupported projects do not advertise an unavailable remix action.

## Phase 4 · Expand only after the proof works

Add a second project that exercises a different edit shape. Measure how much work is reusable and what still needs a project-specific adapter. Use those two projects to decide whether there is enough common behavior for a broader remix interface.

When adding AI would remove a demonstrated point of friction, compare a deterministic baseline with a small hosted-model run on identical tasks. Check structured output validity, useful edits, retries, and cost per successful change. Keep execution and inference budgets separate. Consider paid tiers or cloud execution only after the private flow is useful, costs and limits are measured, and the owner authorizes the change.

Use Gemini for competitor research if a product decision depends on it, and Grok for current market signals when needed. Use Claude for interface copy or public material after the product behavior is settled. Reserve visual identity and motion work for cases where it improves the current workflow or makes the working product easier to explain.

## Immediate handoffs

1. Give Claude the strategy brief and collect its Markdown response.
2. Continue collecting Gemini's independent review from the existing Herdr session. It requested one-time approval for a GitHub metadata and commit check. The review is paused pending that approval or cancellation.
3. Reconcile the candidates and agree on the first scope and contract. Then split the work between Gemini's architecture/frontend and Codex's backend implementation.

