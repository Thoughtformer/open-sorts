import type { Project } from "./catalog.ts";

type SkillListing = Pick<Project,
  "repo" | "name" | "description" | "category" | "categoryIds" | "license" | "kind" | "homepage"
> & { cover?: string };

const listings: SkillListing[] = [
  {"repo":"VoltAgent/awesome-agent-skills","name":"Awesome Agent Skills","description":"Browse reusable instructions for coding assistants by task.","category":"AI Tools for Creatives","categoryIds":["ai","learn"],"license":"MIT","kind":"guide"},
  {"repo":"VoltAgent/awesome-openclaw-skills","name":"Awesome OpenClaw Skills","description":"Find community-built OpenClaw skills by category.","category":"AI Tools for Creatives","categoryIds":["ai"],"license":"MIT","kind":"guide","homepage":"https://clawskills.sh/"},
  {"repo":"anthropics/skills","name":"Anthropic Agent Skills","description":"Read official examples for writing, design, and document workflows.","category":"AI Tools for Creatives","categoryIds":["ai","learn","writing"],"license":null,"kind":"guide"},
  {"repo":"addyosmani/agent-skills","name":"Addy Osmani’s Agent Skills","description":"Give a coding assistant a repeatable workflow for planning, testing, and shipping changes.","category":"AI Tools for Creatives","categoryIds":["ai","business"],"license":"MIT","kind":"library","homepage":"https://skills.addy.ie","cover":"https://addyosmani.com/assets/images/addys-agent-skills.jpg"},
  {"repo":"alirezarezvani/claude-skills","name":"Claude Skills by Alireza Rezvani","description":"Find skill packs for engineering, product work, research, and business.","category":"AI Tools for Creatives","categoryIds":["ai","business"],"license":"MIT","kind":"library"},
  {"repo":"zients/awesome-agent-harness","name":"Awesome Agent Harness","description":"Browse collections of agent skills and workflow tools.","category":"AI Tools for Creatives","categoryIds":["ai","learn"],"license":"MIT","kind":"guide"},
  {"repo":"devanasolver/awesome-agent-skills","name":"Awesome Agent Skills by devanasolver","description":"Browse skill files grouped by what you want an assistant to do.","category":"AI Tools for Creatives","categoryIds":["ai","learn"],"license":"CC0-1.0","kind":"guide"},
  {"repo":"google/skills","name":"Google Agent Skills","description":"Find official skills for Google developer and cloud products.","category":"AI Tools for Creatives","categoryIds":["ai"],"license":"Apache-2.0","kind":"library"},
  {"repo":"google-labs-code/stitch-skills","name":"Google Stitch Skills","description":"Use an assistant with Google Stitch to turn designs into interface components.","category":"Make Art & Design","categoryIds":["art","ai"],"license":"Apache-2.0","kind":"library","homepage":"https://stitch.withgoogle.com/docs/mcp/setup"},
  {"repo":"obsidianmd/obsidian-skills","name":"Obsidian Agent Skills","description":"Help an assistant work with Markdown notes, Bases, and JSON Canvas.","category":"Writing, Publishing & Knowledge","categoryIds":["writing","ai"],"license":"MIT","kind":"library"},
  {"repo":"sanjay3290/ai-skills","name":"AI Skills by Sanjay","description":"Find assistant workflows for research, spreadsheets, messaging, and other utilities.","category":"AI Tools for Creatives","categoryIds":["ai","business"],"license":"Apache-2.0","kind":"library"},
  {"repo":"mblode/agent-skills","name":"Design and Review Skills by Matt Blode","description":"Review typography, interface details, documentation, and pull requests.","category":"Make Art & Design","categoryIds":["art","ai"],"license":"MIT","kind":"library","homepage":"https://blode.co/agent-skills"},
  {"repo":"staruhub/ClaudeSkills","name":"ClaudeSkills by staruhub","description":"Use assistant workflows for research, presentations, and product decisions.","category":"AI Tools for Creatives","categoryIds":["ai","business","writing"],"license":"MIT","kind":"library","homepage":"https://staruhub.github.io/ClaudeSkills/"},
  {"repo":"agent-skills-hub/agent-skills-hub","name":"Agent Skills Hub","description":"Browse reusable skills for multiple assistants and find their original sources.","category":"AI Tools for Creatives","categoryIds":["ai","learn"],"license":"MIT","kind":"guide","homepage":"https://agent-skills-hub.github.io/","cover":"https://raw.githubusercontent.com/agent-skills-hub/agent-skills-hub/main/assets/banner.png"},
  {"repo":"0-uddeshya-0/agent-skills","name":"Agent Skills by Uddeshya","description":"Try workflows that address common mistakes made by coding assistants.","category":"AI Tools for Creatives","categoryIds":["ai","learn"],"license":"MIT","kind":"library"},
  {"repo":"bm629/agent-skills","name":"Agent Skills by bm629","description":"Find workflows for defensive review and managing an assistant’s context.","category":"AI Tools for Creatives","categoryIds":["ai"],"license":"MIT","kind":"library"},
  {"repo":"google/adk-python","name":"Google Agent Development Kit","description":"Build and evaluate AI agents with a Python toolkit.","category":"AI Tools for Creatives","categoryIds":["ai","learn"],"license":"Apache-2.0","kind":"library","homepage":"https://google.github.io/adk-docs/"},
  {"repo":"agentskills/agentskills","name":"Agent Skills Standard","description":"Read the open specification for writing portable skill files.","category":"Learn & Teach","categoryIds":["learn","ai"],"license":"Apache-2.0","kind":"guide","homepage":"https://agentskills.io"},
];

export const agentSkillsCatalog: Project[] = listings.map(({ cover, ...listing }) => {
  const source = `https://github.com/${listing.repo}`;
  const isGuide = listing.kind === "guide";
  return {
    ...listing,
    id: `github:${listing.repo.toLowerCase()}`,
    title: listing.name,
    source,
    origin: "github",
    art: "design",
    vetted: true,
    effort: isGuide ? "browser" : "setup",
    developerOnly: !isGuide,
    keywords: ["agent skills", "coding assistant", "SKILL.md"],
    possibilities: [listing.description],
    requirements: listing.license === null
      ? "Licenses are recorded per skill. Anthropic documents Apache-2.0 for its document skills. Check individual folders before reuse."
      : isGuide
        ? "Browse at the original source. Linked skills can have separate licenses and setup requirements."
        : "Requires a compatible assistant or developer setup. Check licenses and requirements for individual skills and dependencies.",
    ...(cover ? { thumbnail: {
      url: cover,
      creditUrl: source + "#readme",
      creditLabel: `Project header · ${listing.repo}`,
      kind: "header" as const,
    } } : {}),
  };
});

