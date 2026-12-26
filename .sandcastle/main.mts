import { run, claudeCode } from "@ai-hero/sandcastle";
import { docker } from "@ai-hero/sandcastle/sandboxes/docker";

// Works through `ready-for-agent` issues. Run from the repo root: npm run sandcastle
await run({
  agent: claudeCode("opus"),
  sandbox: docker(),
  promptFile: "./.sandcastle/prompt.md",
  maxIterations: 1,
  // Work in a separate worktree so the container never touches the host
  // checkout, its node_modules, or untracked local files.
  branchStrategy: { type: "merge-to-head" },
  hooks: {
    sandbox: {
      onSandboxReady: [{ command: "cd apps/web && npm ci", timeoutMs: 600_000 }],
    },
  },
});
