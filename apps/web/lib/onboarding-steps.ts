export type OnboardingStepId =
  | "welcome"
  | "explore-shelves"
  | "topics-carousel"
  | "search-filters"
  | "source-details"
  | "saved-library"
  | "create-board"
  | "source-board"
  | "planning-flow"
  | "creative-projects"
  | "export-portable"
  | "signin-sync";

export type OnboardingStep = {
  id: OnboardingStepId;
  section: string;
  title: string;
  summary: string;
  detail: string;
  staticCaption: string;
};

export const onboardingSteps: readonly OnboardingStep[] = [
  {
    id: "welcome",
    section: "Welcome",
    title: "Welcome to OpenSorts",
    summary:
      "Find open-source projects (free tools whose makers share how they are built), save what inspires you, and collect ideas for something you want to make.",
    detail:
      "Click Next for a quick tour, or click Skip anytime to start right away. Everything stays in your browser and OpenSorts never runs outside code on your computer.",
    staticCaption:
      "Find projects in Explore, collect ideas on Source board, and download a project brief anytime.",
  },
  {
    id: "explore-shelves",
    section: "Explore",
    title: "Browse curated shelves",
    summary:
      "Explore groups ready-to-try tools into friendly shelves by creative goal, showing real screenshots first so you can see what each tool looks like.",
    detail:
      "Click Explore in the left menu, then click the thumbs-up button to boost favorites just for you, or click Add to board to include a tool in your idea.",
    staticCaption:
      "Explore shelves show screenshots, thumbs-up local boosts, and Add to board buttons.",
  },
  {
    id: "topics-carousel",
    section: "Topics",
    title: "Scroll Topics or open All topics",
    summary:
      "Narrow Explore to one creative area—like art, music, or games—without typing anything.",
    detail:
      "Click the arrow buttons on the Topics bar to scroll across categories, or click All topics to see every topic and subcategory at once.",
    staticCaption:
      "Scroll the horizontal Topics bar or click All topics to jump into any category.",
  },
  {
    id: "search-filters",
    section: "Search",
    title: "Search, filter, or search live sites",
    summary:
      "Describe what you want to make in everyday words, like photo editor or music maker, to find matching projects fast.",
    detail:
      "Type in the search box and click Search. Click Filters to narrow by skill level or license (the rules for how a project may be used), or sign in to search live GitHub and GitLab (websites where creators share project files).",
    staticCaption:
      "Type an everyday goal, click Search or Filters, and optionally sign in for live GitHub and GitLab search.",
  },
  {
    id: "source-details",
    section: "Project link",
    title: "Check details & visit the maker",
    summary:
      "See what a project does, check its license rules, and go straight to the original creator before you rely on it.",
    detail:
      "Click any project card to open its details. Click Visit project source to open the official project link, or open View reviews to see verified reviews when available.",
    staticCaption:
      "Click a card to inspect license details and click Visit project source for the original project link.",
  },
  {
    id: "saved-library",
    section: "Save for later",
    title: "Save for later & organize folders",
    summary:
      "Keep interesting tools in Saved library so you can find them again for future ideas.",
    detail:
      "Click the bookmark icon on any card to save for later. Open Saved library to switch between Grid and File list, click + Add folder, or drag one card onto another to group them.",
    staticCaption:
      "Switch Grid or File list, click + Add folder, and group saved projects together.",
  },
  {
    id: "create-board",
    section: "Start a board",
    title: "Start a board from Explore or your own project",
    summary:
      "Every new board starts from real work—either a tool you discovered or a project you already started elsewhere.",
    detail:
      "Click Start new board inside any Explore card, or click Connect an existing project to bring in your own GitHub or GitLab repo (a project's online folder of files). OpenSorts checks licensing in the background.",
    staticCaption:
      "Click Start new board from Explore or Connect an existing project to create a new board.",
  },
  {
    id: "source-board",
    section: "Source board",
    title: "Source board & Active Board",
    summary:
      "Save and organize open-source projects. Create your own ideas. Take notes. Export for your agent when you're ready to start working on a project idea.",
    detail:
      "Use the Export, Connect, and Save icon buttons right on Source board, fold Active Board when you want focus, or use Change board to switch between saved boards safely.",
    staticCaption:
      "Save and organize open-source projects, take notes, and export for your agent anytime.",
  },
  {
    id: "planning-flow",
    section: "Plan your idea",
    title: "Notes, goals, milestones & research",
    summary:
      "Capture rough thoughts, break work into small steps, and list questions you want answered—every part is optional.",
    detail:
      "Type in Brainstorm & general notes and click Save note. Click + Add Goal or + Add Milestone to check off progress, and add questions under Requested Research (with an opt-in box if you later hand your brief to an AI assistant).",
    staticCaption:
      "Write notes, click + Add Goal or + Add Milestone to track progress, and list Requested Research.",
  },
  {
    id: "creative-projects",
    section: "Creative Projects",
    title: "Revisit boards, link your repo & share",
    summary:
      "Creative Projects stores your saved boards so you can reopen them, track how an idea grew, and optionally publish a public card.",
    detail:
      "Click Reopen on board to keep editing without making duplicates. When you build your own repo later, link it to build a timeline recap. Private repos stay private, OpenSorts never changes GitHub or GitLab visibility, and publishing a public card requires a verified public repo (local uploads stay private).",
    staticCaption:
      "Click Reopen on board, link your repo later, and keep private work separate from published cards.",
  },
  {
    id: "export-portable",
    section: "Take it with you",
    title: "Download a project brief anytime",
    summary:
      "Your ideas and project links are never locked inside OpenSorts—take them anywhere at any stage.",
    detail:
      "Click Export Markdown to download a project brief (a readable text file with your notes, goals, licensing report, and links), or click Download ZIP for a packaged backup folder.",
    staticCaption:
      "Click Export Markdown, Download ZIP, or Export JSON to take your project brief anywhere.",
  },
  {
    id: "signin-sync",
    section: "Sync devices",
    title: "Keep your boards synced (optional)",
    summary:
      "OpenSorts works right away in your browser with no account needed. Sign in only when you want your phone and computer to stay in sync.",
    detail:
      "Click Sync across devices in the bottom-left menu (or Options on mobile) whenever you want automatic cloud sync. Private connected projects always stay scoped to your account.",
    staticCaption:
      "Click Sync across devices in the bottom-left menu whenever you want optional phone-to-desktop sync.",
  },
] as const;

export const gettingStartedStepIds = [
  "welcome",
  "explore-shelves",
  "create-board",
] as const satisfies readonly OnboardingStepId[];

export type GettingStartedStepId = (typeof gettingStartedStepIds)[number];

export const contextualTutorialStepIds = [
  "topics-carousel",
  "search-filters",
  "source-details",
  "saved-library",
  "source-board",
  "planning-flow",
  "creative-projects",
  "export-portable",
  "signin-sync",
] as const satisfies readonly OnboardingStepId[];

export type ContextualTutorialStepId =
  (typeof contextualTutorialStepIds)[number];

const stepById = new Map<OnboardingStepId, OnboardingStep>(
  onboardingSteps.map((step) => [step.id, step]),
);

export const gettingStartedSteps: readonly OnboardingStep[] =
  gettingStartedStepIds.map((id) => stepById.get(id)!);

export function getOnboardingStep(id: OnboardingStepId): OnboardingStep {
  return stepById.get(id) ?? onboardingSteps[0];
}
