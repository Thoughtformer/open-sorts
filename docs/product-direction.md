# OpenSorts product direction

OpenSorts is a private workspace for collecting open-source projects and turning them into ideas you can build. A person should be able to search an everyday term, discover useful and surprising tools, capture an idea or inspiration in seconds, and return later on another device. The same workspace should work for a first project and for dozens of active or future ideas.

## Core workflow

1. Browse and search by what you want to do. See a useful visual where available, plain-language setup details, and a direct link to the original project.
2. Save a repo, or start an idea from scratch. Add tags and optional role notes such as inspiration, starting point, design reference, or something to investigate. A source may inform multiple Creative Projects.
3. Capture a rough idea, general notes, goals, milestones, and research questions on the fly. Support combining ideas and sources while keeping their original attribution.
4. Reopen and organize a backlog across devices. Support manual capture and, where available, a user-authorized import or handoff from the agent or platform they already use.
5. Export a portable project package. Markdown or README should communicate the goal in plain language, along with sources, source roles, constraints, goals, and open research. JSON should preserve structured data for re-import and agent tooling. A ZIP can bundle the files in a predictable layout. Carry over the user's own wording and mark gaps honestly. Keep code and asset reuse decisions traceable to original evidence.
6. Let users explicitly publish when ready. A published project can show its journey from idea to repo and credit the sources that inspired it. Public visibility and an open-source license are separate choices.

## Data and consent

Private by default. Keep drafts on-device in guest mode. A signed-in user who chooses cloud sync has their private board stored for cross-device access, with automatic syncing for that account. Service processing for syncing, live search, or a user-invoked integration must be described accurately. Keep project contents out of analytics and marketing. Sending selected content to an agent, publishing it, and licensing it for reuse each need clear consent. Source projects retain their own terms and attribution.

## Product priorities

- Earn trust on the first search. Rank practical, relevant projects ahead of keyword collisions, with readable cards and useful screen captures.
- Make capture and returning to ideas equally easy on phone and desktop. Provide organization for a large backlog without adding friction to a first note.
- Make export immediately useful. A novice should be able to give the result to their agent without rewriting a long prompt. An experienced builder should be able to scan, revise, re-import, and hand off in batches. Measure whether the export actually saves effort.
- Add native integrations after the portable handoff works. Each integration should improve capture or return-to-work and respect the permission boundary.
- Keep discovery evolving through curated sources and verified useful projects. Judge the product on what users find, save, reopen, and use.

## Pilot evidence to collect

Watch whether a new user finds a tool worth trying, starts or imports an idea, saves sources across different roles, adds a note on a phone, opens it later on desktop, and exports a brief they would actually hand to an agent. Check guest local storage, automatic signed-in sync and account isolation, export/re-import fidelity, and explicit publication separately.

## Fast creative loop

Discover → brainstorm → optionally add a quick plan or goals → repeat freely → optionally prioritize and refine → export any idea at any time → build with your agent → return to discover or pick up a queued idea on any device.

Make it easy to jot a raw thought directly from a project result and keep browsing in place. Preserve the source and the user's reason for saving it. A project starts with whatever the user has today. Goals, research, priorities, and implementation detail are optional. Treat the board as a creative backlog that can grow at the user's pace.

Research voluntary return-to-work patterns for AI-assisted beginners, experienced developers, and people who prefer short, low-friction interactions. Check evidence for quick capture, resume, inline editing, undo, contextual hints, and optional reminders. Use observable behavior and accessible defaults. Avoid inferring diagnoses or treating engagement as time spent. Ask whether a feature helps people capture an idea, resume it, or start building. Preserve the approved visual design and minimal UI.

Export should do the articulation work behind the scenes. From rough notes and optional details, generate a readable brief with the objective, the user's inputs and preferences, sources and their roles, known constraints, open decisions, and optional research requests. Keep optional sections conditional, distinguish open questions from decisions, and preserve source attribution. Include structured JSON for round trips. A user should be able to preview and export at any point without filling a form or writing a long agent prompt. Test sparse notes, mature ideas, multiple sources, and optional research on desktop and mobile.
