"use client";
import Link from "next/link";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import {
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Compass,
  Download,
  ExternalLink,
  FolderKanban,
  Layers3,
  Lightbulb,
  LogIn,
  Pencil,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Settings,
  SlidersHorizontal,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import {
  curatedCatalog,
  findCatalogProjectBySource,
  findCuratedProjects,
  type Project,
} from "@/lib/catalog";
import { safeShareRepoUrl } from "@/lib/share-links";
import {
  MAX_CONNECTED_PROJECTS,
  MAX_CREATIVE_PROJECTS,
  SOURCE_ROLE_LABELS,
  addBoardNote,
  allProjects,
  checkWorkspaceLimits,
  createBoardFromConnectedProject,
  createBoardFromDiscovery,
  createLibraryFolder,
  createSeparateIdea,
  deleteCreativeProject,
  deleteLibraryFolder,
  groupLibraryItemsIntoFolder,
  hasUnsavedBoardChanges,
  initialState,
  linkOutcomeRepoToCreativeProject,
  matchesPrivateSearch,
  moveLibraryItemToFolder,
  normalizeLibraryLayout,
  readState,
  registerProjects,
  removeConnectedProject,
  removeFromBoard,
  renameCreativeProject,
  renameLibraryFolder,
  reopenCreativeProject,
  reorderLibraryFolders,
  reorderLibraryItems,
  saveCreativeProject,
  setCreativeProjectPublishedState,
  setLibraryViewMode,
  setSavedProjectNote,
  storageKey,
  switchCreativeProjectBoard,
  toggleLocalUpvote,
  toggleRelatedCreativeProject,
  updateBoardDetails,
  upsertBoardLicensingEntry,
  upsertConnectedProject,
  type ConnectedProject,
  type CreativeProject,
  type SourceRole,
  type WorkspaceState,
} from "@/lib/workspace";
import {
  buildLicenseReportEntry,
  noteMetaPrefsStorageKey,
  type NoteMetaPreferences,
} from "@/lib/licensing-report";
import {
  CONTEXTUAL_TIPS,
  CONTEXTUAL_TIP_ORDER,
  EXPLORE_INTRO_COPY,
  SAVED_INTRO_COPY,
  dismissContextualTip,
  readDismissedTips,
  replayContextualTip,
  resetAllContextualTips,
  type ContextualTipId,
} from "@/lib/contextual-tips";
import {
  applyAccessibilityPrefsToDocument,
  defaultAccessibilityPrefs,
  defaultProfileSettings,
  readAccessibilityPrefs,
  readLocalProfileSettings,
  type AccessibilityPreferences,
  type UserProfileSettings,
} from "@/lib/profile-settings";
import { createPrefixedId } from "@/lib/id";
import { collectLikedProjects } from "@/lib/workspace-extensions";
import {
  appendPrivateDraftToWorkspace,
  creativeProjectToPortableDraft,
  parsePortableDraftJson,
} from "@/lib/portable-draft";
import {
  applyLocalUpvoteOrdering,
  assessProjectHealth,
  buildInitialExploreShelves,
  curateDiscoveryPage,
} from "@/lib/discovery-quality";
import { discoveryCandidates } from "@/lib/discovery-candidates";
import {
  buildCreativeProjectBrief,
  buildCreativeProjectResumeBrief,
  buildWorkspaceBrief,
  buildWorkspaceResumeBrief,
} from "@/lib/workspace-handoff";
import { reviewedSetup, startingPointFor } from "@/lib/starting-points";
import {
  exportLedRemix,
  ledPalette,
  remixFilename,
  toRemixSources,
  type LedRemix,
} from "@/lib/led-remix";
import {
  audioSynthFilename,
  canonicalAudioSynthFoundation,
  canonicalAudioSynthProject,
  formatAudioSynthSummary,
  isCanonicalAudioSynthProject,
  renderAudioSynthHtml,
  type AudioSynthRemix,
} from "@/lib/audiosynth-remix";
import {
  categoryByName,
  licenseSummary,
  matchesFacets,
  matchesSubcategory,
  taxonomy,
  type FacetFilters,
} from "@/lib/taxonomy";
import { useDiscovery } from "@/hooks/use-discovery";
import { ProjectVisual } from "@/components/project-visual";
import { SortMark } from "@/components/sort-mark";
import { StartingPointCard } from "@/components/starting-point-card";
import { LedPilot } from "@/components/led-pilot";
import { AudioSynthRemixStudio } from "@/components/audiosynth-remix";
import { ShortlistBriefPanel } from "@/components/shortlist-brief";
import { BoardSync } from "@/components/board-sync";
import { ContextualTip } from "@/components/contextual-tip";
import { DelayedTooltip, InfoPopover } from "@/components/info-popover";
import { ShareRepoPopover } from "@/components/share-repo-popover";
import { SettingsDialog } from "@/components/settings-dialog";
import { PublicProfileDialog } from "@/components/public-profile-dialog";
import { ExportHandoffDialog } from "@/components/export-handoff-dialog";
import { CommunityLeadsDialog } from "@/components/community-leads-dialog";
import { ThemeToggle } from "@/components/theme-toggle";
import { GuidedWalkthrough } from "@/components/guided-walkthrough";
import { StartupSplash } from "@/components/startup-splash";
import { TutorialTipModal } from "@/components/tutorial-tip-modal";
import type { ContextualTutorialStepId } from "@/lib/onboarding-steps";
import {
  dismissActiveTutorialTip,
  enqueueTutorialTip,
  markTutorialSeen,
  readTutorialSeen,
  resetTutorialSeen,
  type TutorialQueueState,
  type TutorialSeenMap,
} from "@/lib/tutorial-tips";
import { ActiveBoardWorkspace } from "@/components/active-board-workspace";
import { CreativeProjectsView } from "@/components/creative-projects-view";
import {
  ConnectProjectDialog,
  type ConnectLicensingCheck,
} from "@/components/connect-project-dialog";
import { LicensingDetailsDialog } from "@/components/licensing-details-dialog";
import { PublishProjectDialog } from "@/components/publish-project-dialog";
import { ProjectReviewsSection } from "@/components/project-reviews-section";
import type { CommunityProjectCard } from "@/lib/community-projects-server";
import { SavedLibraryView } from "@/components/saved-library-view";
import { LocalImage } from "@/components/local-image";
import {
  defaultLandingView,
  introSeenStorageKey,
  onboardingStorageKey,
  resolveInitialIntroFlow,
  type InitialIntroPhase,
} from "@/lib/startup-splash";

type View = "workspace" | "projects" | "saved" | "explore";

const categoryLabels: Record<string, string> = {
  "Make Art & Design": "Make Art",
  "Make Music & Audio": "Make Music",
  "Writing, Publishing & Knowledge": "Tell a Story",
  "Games & Interactive Experiences": "Build a Game",
  "Make Physical Things": "Physical Things",
  "Run a Project, Business or Site": "Run a Project",
  "Weird & Experimental": "Odd Sorts",
};

const categoryLabel = (name: string) => categoryLabels[name] ?? name;

function isGitHubRepoProject(project: Project): boolean {
  return (
    project.origin !== "gitlab" &&
    project.source.startsWith("https://github.com/")
  );
}

function sourceHostLabel(project: Project): string {
  const src = project.source.toLowerCase();
  if (project.origin === "gitlab" || src.includes("gitlab.com/")) return "GitLab";
  if (src.includes("invent.kde.org/")) return "KDE Invent";
  if (src.includes("gitlab.gnome.org/")) return "GNOME GitLab";
  if (src.includes("github.com/")) return "GitHub";
  return "Official site";
}

function shortSourceDisplay(url: string): string {
  return url.replace(/^https?:\/\/(?:www\.)?/i, "").replace(/\/+$/, "");
}

const defaultFacets: FacetFilters = {
  platform: "any",
  effort: "any",
  skill: "any",
  recent: false,
  replaces: "",
  tinkerers: false,
  newcomer: false,
};

export default function Home() {
  const [state, setState] = useState<WorkspaceState>(initialState);
  const [ready, setReady] = useState(false);
  const [warning, setWarning] = useState("");
  const [view, setView] = useState<View>(defaultLandingView);
  const [introPhase, setIntroPhase] = useState<"checking" | InitialIntroPhase>(
    "checking",
  );
  const [splashReplay, setSplashReplay] = useState(false);
  const [tutorialSeen, setTutorialSeen] = useState<TutorialSeenMap>({});
  const [tutorialStorageOk, setTutorialStorageOk] = useState(false);
  const [tutorialQueue, setTutorialQueue] = useState<TutorialQueueState>({
    active: null,
    queue: [],
  });
  const [splashFadingToGuide, setSplashFadingToGuide] = useState(false);
  const [guideRunId, setGuideRunId] = useState(0);
  const [optionsMenuOpen, setOptionsMenuOpen] = useState(false);
  const optionsMenuRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [libraryQuery, setLibraryQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [ideaSearchContext, setIdeaSearchContext] = useState("");
  const [category, setCategory] = useState("Everything");
  const [subcategory, setSubcategory] = useState("");
  const [source, setSource] = useState("github");
  const [license, setLicense] = useState("any");
  const [sort, setSort] = useState("featured");
  const [likedOnly, setLikedOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [facets, setFacets] = useState<FacetFilters>(defaultFacets);

  const [prompt, setPrompt] = useState("");
  const [detail, setDetail] = useState<Project | null>(null);
  const [info, setInfo] = useState<"about" | "reset" | "categories" | null>(null);
  const [boardContextMenu, setBoardContextMenu] = useState<{
    project: Project;
    x: number;
    y: number;
  } | null>(null);
  const [pendingBoardDelete, setPendingBoardDelete] = useState<Project | null>(
    null,
  );
  const [notice, setNotice] = useState("");
  const [packingWorkspace, setPackingWorkspace] = useState(false);
  const [activeBoardCollapsed, setActiveBoardCollapsed] = useState(false);
  const [sidebarActiveCollapsed, setSidebarActiveCollapsed] = useState(false);
  const [connectDialogOpen, setConnectDialogOpen] = useState(false);
  const [editingConnected, setEditingConnected] =
    useState<ConnectedProject | null>(null);
  const [pendingSwitchTargetId, setPendingSwitchTargetId] = useState<
    string | null
  >(null);
  const [switchDraftTitle, setSwitchDraftTitle] = useState("");
  const [switchDraftError, setSwitchDraftError] = useState("");
  const [syncDialogOpen, setSyncDialogOpen] = useState(false);
  const [communityLeadsOpen, setCommunityLeadsOpen] = useState(false);
  const [perPage, setPerPage] = useState<12 | 24 | 36>(12);
  const [localPage, setLocalPage] = useState(1);
  const [syncMeta, setSyncMeta] = useState({
    signedIn: false,
    hasConflict: false,
    busy: false,
    chatGPT: false,
  });
  const [licensingDialogTarget, setLicensingDialogTarget] = useState<
    null | { kind: "active" } | { kind: "project"; projectId: string }
  >(null);
  const [publishDialog, setPublishDialog] = useState<{
    mode: "link-repo" | "publish";
    projectId: string;
  } | null>(null);
  const [communityCards, setCommunityCards] = useState<CommunityProjectCard[]>(
    [],
  );
  const [noteMetaPrefs, setNoteMetaPrefs] = useState<NoteMetaPreferences>({
    showDate: false,
    showTime: false,
  });
  const [dismissedTips, setDismissedTips] = useState<Set<ContextualTipId>>(
    () =>
      new Set<ContextualTipId>([
        "explore-save",
        "board-jot",
        "board-plan",
        "sync-open",
        "export-open",
      ]),
  );
  const [quickNoteProjectId, setQuickNoteProjectId] = useState<string | null>(
    null,
  );
  const [quickWhyDraft, setQuickWhyDraft] = useState("");
  const [quickRoleDraft, setQuickRoleDraft] = useState<SourceRole | null>(null);
  const [exportDialogTarget, setExportDialogTarget] = useState<
    null | { kind: "active" } | { kind: "project"; project: CreativeProject }
  >(null);

  const [inspecting, setInspecting] = useState(false);
  const [inspectionError, setInspectionError] = useState("");
  const [previewsLoading, setPreviewsLoading] = useState(false);

  const [savedRemixes, setSavedRemixes] = useState<LedRemix[]>([]);
  const [openRemixRequest, setOpenRemixRequest] = useState<{
    id: string;
    nonce: number;
  } | null>(null);
  const [studioRequested, setStudioRequested] = useState(false);

  const [savedAudioSynthRemixes, setSavedAudioSynthRemixes] = useState<
    AudioSynthRemix[]
  >([]);
  const [openAudioSynthRequest, setOpenAudioSynthRequest] = useState<{
    id: string;
    nonce: number;
  } | null>(null);
  const [audioSynthStudioRequested, setAudioSynthStudioRequested] = useState(false);
  const [openAudioSynthStudioNonce, setOpenAudioSynthStudioNonce] = useState(0);
  const [downloadingAudioSynthId, setDownloadingAudioSynthId] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<
    "theme" | "accessibility" | "privacy" | "account"
  >("theme");
  const [publicProfileTarget, setPublicProfileTarget] = useState<{
    projectId: string;
    displayName?: string;
  } | null>(null);
  const [profileSettings, setProfileSettings] = useState<UserProfileSettings>(
    defaultProfileSettings,
  );
  const [a11yPrefs, setA11yPrefs] = useState<AccessibilityPreferences>(
    defaultAccessibilityPrefs,
  );

  const detailDialog = useRef<HTMLDialogElement>(null);
  const infoDialog = useRef<HTMLDialogElement>(null);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const attemptedPreviews = useRef(new Set<string>());
  const [attemptedPreviewIds, setAttemptedPreviewIds] = useState<string[]>([]);
  const previewBusy = useRef(false);

  const chosenCategory = categoryByName(category);
  const topicsRow = useRef<HTMLDivElement>(null);
  const [topicEdges, setTopicEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const row = topicsRow.current;
    if (!row) return;
    function updateEdges() {
      if (!row) return;
      setTopicEdges({
        left: row.scrollLeft > 1,
        right: row.scrollLeft + row.clientWidth < row.scrollWidth - 1,
      });
    }
    const resize = new ResizeObserver(updateEdges);
    resize.observe(row);
    row.addEventListener("scroll", updateEdges, { passive: true });
    updateEdges();
    return () => {
      resize.disconnect();
      row.removeEventListener("scroll", updateEdges);
    };
  }, [view]);

  function scrollTopics(direction: number) {
    const row = topicsRow.current;
    if (!row) return;
    row.scrollBy({
      left: direction * Math.max(120, row.clientWidth * 0.75),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }


  const projects = allProjects(state);
  const discovery = useDiscovery(
    submittedQuery,
    category,
    view === "explore",
    source,
    license,
    sort === "name" ? "featured" : sort,
    subcategory,
    (items) => setState((s) => registerProjects(s, items)),
    perPage,
  );

  const selected = projects.filter((p) => state.selected.includes(p.id));

  const activeFilterCount =
    (likedOnly ? 1 : 0) +
    (source !== "github" ? 1 : 0) +
    (license !== "any" ? 1 : 0) +
    (sort !== "featured" ? 1 : 0) +
    (subcategory ? 1 : 0) +
    (facets.tinkerers ? 1 : 0) +
    (facets.newcomer ? 1 : 0) +
    (facets.platform !== "any" ? 1 : 0) +
    (facets.effort !== "any" ? 1 : 0) +
    (facets.skill !== "any" ? 1 : 0) +
    (facets.recent ? 1 : 0) +
    (facets.replaces.trim() ? 1 : 0);

  const upvotedIds = state.upvoted ?? [];

  function communityCardToProject(card: CommunityProjectCard): Project {
    return {
      id: card.id,
      name: card.name,
      title: card.name,
      description: card.description,
      category: card.category,
      art: "notes",
      repo: card.repo,
      source: card.sourceUrl,
      origin: card.origin,
      ...(card.homepage ? { homepage: card.homepage } : {}),
      keywords: [card.name.toLowerCase()],
      possibilities: [],
      requirements:
        "Published by an OpenSorts creator with a verified public repository. Inspect license and setup files at source.",
      license: card.license,
      ...(card.coverUrl
        ? {
            thumbnail: {
              url: card.coverUrl,
              creditUrl: card.sourceUrl,
              creditLabel: card.coverCredit ?? `Creator cover · ${card.repo}`,
              kind: "header",
            },
          }
        : {}),
    };
  }

  const communityLikedProjects = communityCards
    .filter((card) => card.viewerUpvoted)
    .map(communityCardToProject);

  const likedProjects = collectLikedProjects({
    allKnownProjects: [
      ...projects,
      ...(discovery.data?.projects ?? []).map((p) =>
        projects.find((x) => x.id === p.id) ?? p,
      ),
    ],
    upvotedIds,
    communityLikedProjects,
    sort,
  });

  const likedCount = likedProjects.length;

  const hydrateProject = (p: Project) => {
    const stored = projects.find((x) => x.id === p.id);
    if (!stored) return p;
    return p.thumbnail && !stored.thumbnail
      ? { ...stored, thumbnail: p.thumbnail }
      : stored;
  };

  const curatedExploreCandidates = (() => {
    const activeQuery = submittedQuery;
    const base = activeQuery.trim()
      ? findCuratedProjects(activeQuery)
      : curatedCatalog;
    return base
      .map(hydrateProject)
      .filter((p) => {
        if (
          category !== "Everything" &&
          !p.categoryIds?.includes(chosenCategory?.id ?? "")
        ) {
          return false;
        }
        if (!matchesSubcategory(p, category, subcategory)) {
          return false;
        }
        if (source === "gitlab") {
          const src = p.source.toLowerCase();
          if (
            p.origin !== "gitlab" &&
            !src.includes("gitlab.com/") &&
            !src.includes("invent.kde.org/") &&
            !src.includes("gitlab.gnome.org/")
          ) {
            return false;
          }
        }
        if (
          license !== "any" &&
          p.license?.toLowerCase() !== license.toLowerCase()
        ) {
          return false;
        }
        return true;
      });
  })();

  const exploreBaseResults =
    view === "saved"
      ? projects.filter((p) => {
          const note = state.savedNotes?.[p.id];
          return matchesPrivateSearch(libraryQuery, [
            p.name,
            p.title,
            p.description,
            p.category,
            ...(p.keywords ?? []),
            note?.why,
            note?.role ? SOURCE_ROLE_LABELS[note.role] : undefined,
          ]);
        })

      : curateDiscoveryPage(
          [
            ...(!discovery.data || discovery.data.page === 1 ? curatedExploreCandidates : []),
            ...(discovery.data?.projects ?? []).map(hydrateProject),
          ],
          {
            category,
            explicitQuery: submittedQuery,
            sort: sort === "name" ? "featured" : sort,
            limit: discovery.data ? perPage : curatedExploreCandidates.length,
          },
        ).projects;

  const filteredResults = exploreBaseResults
    .filter(
      (p) =>
        (view !== "saved" || state.saved.includes(p.id)) &&
        (view !== "saved" ||
          category === "Everything" ||
          p.categoryIds?.includes(chosenCategory?.id ?? "")) &&
        matchesFacets(p, facets) &&
        (view !== "saved" || matchesSubcategory(p, category, subcategory)),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "stars"
          ? (b.stars ?? -1) - (a.stars ?? -1)
          : sort === "updated"
            ? (Date.parse(b.updatedAt ?? "") || 0) -
              (Date.parse(a.updatedAt ?? "") || 0)
            : 0,
    );

  const results = likedOnly
    ? likedProjects
    : applyLocalUpvoteOrdering(filteredResults, upvotedIds, sort);

  const isLivePagedMode =
    view === "explore" && !likedOnly && Boolean(discovery.data);
  const localTotalPages = Math.max(1, Math.ceil(results.length / perPage));
  const safeLocalPage = Math.min(localPage, localTotalPages);
  const displayedResults = isLivePagedMode
    ? results
    : results.slice((safeLocalPage - 1) * perPage, safeLocalPage * perPage);
  const currentPageNumber = isLivePagedMode
    ? (discovery.data?.page ?? discovery.page)
    : safeLocalPage;
  const totalPageCount = isLivePagedMode
    ? (discovery.data?.maxPages ?? (discovery.data?.hasMore ? currentPageNumber + 1 : currentPageNumber))
    : localTotalPages;
  const paginationWindow = (() => {
    const maxButtons = 5;
    let start = Math.max(1, currentPageNumber - Math.floor(maxButtons / 2));
    const end = Math.min(totalPageCount, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    const pages: number[] = [];
    for (let p = start; p <= end; p++) pages.push(p);
    return pages;
  })();

  const activeExploreQuery = (
    submittedQuery
  ).trim();
  const isInitialExploreOverview =
    view === "explore" &&
    !likedOnly &&
    category === "Everything" &&
    !activeExploreQuery &&
    activeFilterCount === 0;

  const initialExploreShelves = isInitialExploreOverview
    ? buildInitialExploreShelves(
        [
          ...curatedCatalog.map(hydrateProject),
          ...(discovery.data?.projects ?? []).map(hydrateProject),
        ].filter((p) => matchesFacets(p, facets)),
        { perCategory: 5, upvotedIds },
      ).filter((shelf) => shelf.projects.length > 0)
    : [];

  const initialExploreShownCount = initialExploreShelves.reduce(
    (sum, shelf) => sum + shelf.projects.length,
    0,
  );

  const startingPoint =
    view === "explore" &&
    !likedOnly &&
    source === "github" &&
    category === "Everything" &&
    license === "any" &&
    !subcategory &&
    Object.values(facets).every(
      (value) => value === "any" || value === "" || value === false,
    )
      ? startingPointFor(submittedQuery)
      : undefined;

  const latestIdea = state.messages.findLast((message) => message.role === "user");
  const ideaStartingPoint = latestIdea && startingPointFor(latestIdea.text);
  const setup = detail ? reviewedSetup(detail.repo, detail.source) : undefined;

  const [prevDetailId, setPrevDetailId] = useState(detail?.id);
  if (prevDetailId !== detail?.id) {
    setPrevDetailId(detail?.id);
    if (inspectionError) setInspectionError("");
  }

  // Load explicitly published community project cards when shared D1 catalog is available
  useEffect(() => {
    let active = true;
    fetch("/api/shared-projects")
      .then((r) => (r.ok ? (r.json() as Promise<{ cards?: CommunityProjectCard[] }>) : null))
      .then((data) => {
        if (active && Array.isArray(data?.cards)) {
          setCommunityCards(data.cards);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [state.creativeProjects]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const r = readState(localStorage.getItem(storageKey));
        setState(r.state);
        if (r.recovered) {
          setWarning(
            "Your previous board could not be fully restored. You can keep working and export a fresh copy.",
          );
        }
      } catch {
        setWarning(
          "Browser storage is unavailable. Export your board before leaving.",
        );
      }
      try {
        const savedNotePrefs = localStorage.getItem(noteMetaPrefsStorageKey);
        if (savedNotePrefs) {
          const parsed = JSON.parse(savedNotePrefs) as Partial<NoteMetaPreferences>;
          setNoteMetaPrefs({
            showDate: parsed.showDate === true,
            showTime: parsed.showTime === true,
          });
        }
      } catch {
        // Ignore storage errors for optional preferences.
      }
      setDismissedTips(readDismissedTips());
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      queueMicrotask(() => {
        if (active) {
          setWarning(
            "Your board could not be saved in this browser. Export it before leaving.",
          );
        }
      });
    }
    return () => {
      active = false;
    };
  }, [ready, state]);

  useEffect(() => {
    if (detail) detailDialog.current?.showModal();
    else detailDialog.current?.close();
  }, [detail]);

  useEffect(() => {
    if (info) infoDialog.current?.showModal();
    else infoDialog.current?.close();
  }, [info]);

  useEffect(() => {
    if (pendingBoardDelete) deleteDialog.current?.showModal();
    else deleteDialog.current?.close();
  }, [pendingBoardDelete]);

  useEffect(() => {
    if (!boardContextMenu) return;
    const dismiss = () => setBoardContextMenu(null);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    window.addEventListener("click", dismiss);
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("click", dismiss);
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [boardContextMenu]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [view]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3200);
    return () => clearTimeout(t);
  }, [notice]);

  // WCAG 2.2 SC 2.4.11 (Focus Not Obscured): keep focused controls inside <main>
  // clear of the sticky topbar and fixed bottom mobile navigation bar.
  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (!target.closest("main#main") || target.closest("dialog[open]")) return;
      const isFormControl =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT";
      let focusVisible = false;
      try {
        focusVisible = target.matches(":focus-visible");
      } catch {
        focusVisible = true;
      }
      if (!focusVisible && !isFormControl) return;
      requestAnimationFrame(() => {
        const rect = target.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;
        const topbar = document.querySelector(".topbar");
        const topbarRect =
          topbar && getComputedStyle(topbar).display !== "none"
            ? topbar.getBoundingClientRect()
            : null;
        const mobileNav = document.querySelector(".mobile-nav");
        const mobileNavRect =
          mobileNav && getComputedStyle(mobileNav).display !== "none"
            ? mobileNav.getBoundingClientRect()
            : null;
        const safeTop = (topbarRect ? topbarRect.bottom : 0) + 12;
        const safeBottom =
          (mobileNavRect ? mobileNavRect.top : window.innerHeight) - 12;
        if (rect.top < safeTop) {
          window.scrollBy({ top: rect.top - safeTop, behavior: "instant" });
        } else if (rect.bottom > safeBottom) {
          window.scrollBy({ top: rect.bottom - safeBottom, behavior: "instant" });
        }
      });
    };
    document.addEventListener("focusin", onFocusIn, true);
    return () => document.removeEventListener("focusin", onFocusIn, true);
  }, []);

  useEffect(() => {
    const localProfile = readLocalProfileSettings();
    const localA11y = readAccessibilityPrefs();
    queueMicrotask(() => {
      setProfileSettings(localProfile);
      setA11yPrefs(localA11y);
      applyAccessibilityPrefsToDocument(localA11y);
    });
  }, []);

  useEffect(() => {
    if (!syncMeta.signedIn) {
      queueMicrotask(() => setProfileSettings(readLocalProfileSettings()));
      return;
    }
    let active = true;
    queueMicrotask(() => {
      if (active) setProfileSettings(defaultProfileSettings);
    });
    const headers: Record<string, string> = {};
    try {
      const raw = localStorage.getItem("opensorts-managed-auth");
      const parsed = raw ? (JSON.parse(raw) as { access_token?: string }) : null;
      if (typeof parsed?.access_token === "string") {
        headers.Authorization = `Bearer ${parsed.access_token}`;
      }
    } catch {
      // Ignore storage access errors in restricted modes.
    }
    fetch("/api/profile", { headers })
      .then((res) =>
        res.ok ? (res.json() as Promise<{ profile?: UserProfileSettings }>) : null,
      )
      .then((data) => {
        if (!active || !data?.profile) return;
        setProfileSettings(data.profile);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [syncMeta.signedIn]);

  function finishSplash() {
    try {
      localStorage.setItem(introSeenStorageKey, "1");
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
    if (introPhase === "splash-to-guide") {
      setSplashFadingToGuide(false);
      setIntroPhase("guide");
      return;
    }
    setIntroPhase("done");
  }

  function finishOnboarding() {
    try {
      localStorage.setItem(introSeenStorageKey, "1");
      localStorage.setItem(onboardingStorageKey, "done");
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
    setSplashFadingToGuide(false);
    setIntroPhase("done");
  }

  function replayQuickGuide() {
    setOptionsMenuOpen(false);
    setInfo(null);
    setSplashFadingToGuide(false);
    setGuideRunId((n) => n + 1);
    setIntroPhase("guide");
  }

  useLayoutEffect(() => {
    let active = true;
    const reducedMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const search =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : new URLSearchParams();
    const replay = search.get("intro") === "replay";
    const projectParam = search.get("project");
    const sharedSource = projectParam ? safeShareRepoUrl(projectParam) : null;
    const sharedProject = sharedSource
      ? findCatalogProjectBySource(sharedSource)
      : undefined;
    let onboardingDone = false;
    try {
      onboardingDone = localStorage.getItem(introSeenStorageKey) === "1";
    } catch {
      onboardingDone = false;
    }
    const resolved = resolveInitialIntroFlow({
      replay,
      reducedMotion,
      onboardingDone,
      openSharedProject: Boolean(sharedProject),
    });
    queueMicrotask(() => {
      if (!active) return;
      const tutorialState = readTutorialSeen();
      setTutorialStorageOk(tutorialState.available);
      setTutorialSeen(tutorialState.seen);
      setSplashReplay(resolved.replay);
      setSplashFadingToGuide(false);
      setIntroPhase(resolved.phase);
      if (sharedProject) {
        setView("explore");
        setDetail(sharedProject);
        if (sharedProject.category) setCategory(sharedProject.category);
      }
      if (resolved.phase === "done") {
        delete document.documentElement.dataset.introCover;
        delete document.documentElement.dataset.splashPending;
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!optionsMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        optionsMenuRef.current &&
        !optionsMenuRef.current.contains(event.target as Node)
      ) {
        setOptionsMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOptionsMenuOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [optionsMenuOpen]);

  function chooseCategory(name: string) {
    setCategory(name);
    setSubcategory("");
    setInfo(null);
  }

  function resetAllFilters() {
    setLikedOnly(false);
    setSource("github");
    setLicense("any");
    setSort("featured");
    setSubcategory("");
    setFacets(defaultFacets);
  }

  function handleDismissTip(id: ContextualTipId) {
    setDismissedTips(dismissContextualTip(id));
  }

  function triggerTutorialTip(stepId: ContextualTutorialStepId) {
    if (introPhase !== "done") return;
    setTutorialQueue((current) =>
      enqueueTutorialTip(current, stepId, tutorialSeen, tutorialStorageOk),
    );
  }

  function handleDismissTutorialTip(stepId: ContextualTutorialStepId) {
    const updated = markTutorialSeen(stepId);
    setTutorialStorageOk(updated.available);
    setTutorialSeen(updated.seen);
    setTutorialQueue((current) => dismissActiveTutorialTip(current));
  }

  useEffect(() => {
    if (introPhase !== "done" || !tutorialStorageOk || !detail) return;
    queueMicrotask(() => {
      setTutorialQueue((c) => enqueueTutorialTip(c, "source-details", tutorialSeen, true));
    });
  }, [introPhase, tutorialStorageOk, detail, tutorialSeen]);

  useEffect(() => {
    if (introPhase !== "done" || !tutorialStorageOk) return;
    queueMicrotask(() => {
      if (view === "saved") {
        setTutorialQueue((c) => enqueueTutorialTip(c, "saved-library", tutorialSeen, true));
      } else if (view === "workspace") {
        setTutorialQueue((c) => enqueueTutorialTip(c, "source-board", tutorialSeen, true));
        if (state.selected.length > 0) {
          setTutorialQueue((c) => enqueueTutorialTip(c, "export-portable", tutorialSeen, true));
        }
      } else if (view === "projects") {
        setTutorialQueue((c) => enqueueTutorialTip(c, "creative-projects", tutorialSeen, true));
      }
    });
  }, [introPhase, tutorialStorageOk, view, state.selected.length, tutorialSeen]);

  useEffect(() => {
    if (introPhase !== "done" || !tutorialStorageOk || (!settingsOpen && !syncDialogOpen)) return;
    queueMicrotask(() => {
      setTutorialQueue((c) => enqueueTutorialTip(c, "signin-sync", tutorialSeen, true));
    });
  }, [introPhase, tutorialStorageOk, settingsOpen, syncDialogOpen, tutorialSeen]);

  function handleResetTips() {
    resetAllContextualTips();
    resetTutorialSeen();
    const fresh = readTutorialSeen();
    setTutorialStorageOk(fresh.available);
    setTutorialSeen(fresh.seen);
    setTutorialQueue({ active: null, queue: [] });
    setDismissedTips(new Set());
    setOptionsMenuOpen(false);
    setNotice("Inline feature tips are enabled again.");
  }

  function handleReplaySingleTip(id: ContextualTipId) {
    setDismissedTips(replayContextualTip(id));
    setOptionsMenuOpen(false);
    if (id === "explore-save") {
      setView("explore");
    } else if (id === "board-jot" || id === "board-plan") {
      setView("workspace");
    } else if (id === "sync-open") {
      setSyncDialogOpen(true);
    } else if (id === "export-open") {
      setExportDialogTarget({ kind: "active" });
    }
    setNotice(`Showing tip: ${CONTEXTUAL_TIPS[id].title}.`);
  }

  function toggle(id: string, key: "selected" | "saved") {
    const adding = !state[key].includes(id);
    if (adding && state[key].length >= 100) {
      setNotice(
        "This board keeps up to 100 projects per list. Export or remove one to make room.",
      );
      return;
    }
    setState((s) => ({
      ...s,
      [key]: s[key].includes(id)
        ? s[key].filter((x) => x !== id)
        : [...s[key], id],
    }));
    if (key === "saved") {
      if (adding && view === "explore") {
        const existing = state.savedNotes?.[id];
        setQuickNoteProjectId(id);
        setQuickWhyDraft(existing?.why ?? "");
        setQuickRoleDraft(existing?.role ?? null);
      } else if (!adding && quickNoteProjectId === id) {
        setQuickNoteProjectId(null);
      }
    }
  }

  function handleLocalUpvote(project: Project) {
    const already = (state.upvoted ?? []).includes(project.id);
    setState((s) => toggleLocalUpvote(registerProjects(s, [project]), project.id));
    setNotice(
      already
        ? `Removed local upvote for ${project.name} (browser only).`
        : `Upvoted ${project.name} locally — saved only in this browser.`,
    );
  }

  async function handleToggleCommunityVote(cardId: string, projectName: string) {
    try {
      let token: string | null = null;
      try {
        const raw = localStorage.getItem("opensorts-managed-auth");
        if (raw) {
          const parsed = JSON.parse(raw) as { access_token?: string };
          if (typeof parsed?.access_token === "string") token = parsed.access_token;
        }
      } catch {
        token = null;
      }
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;
      const resp = await fetch("/api/shared-projects/vote", {
        method: "POST",
        headers,
        body: JSON.stringify({ projectId: cardId }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        upvoted?: boolean;
        upvoteCount?: number;
        error?: string;
      };
      if (!resp.ok) {
        throw new Error(data.error || "Sign in to update your vote.");
      }
      if (typeof data.upvoted === "boolean" && typeof data.upvoteCount === "number") {
        setCommunityCards((prev) =>
          prev.map((c) =>
            c.id === cardId
              ? { ...c, viewerUpvoted: data.upvoted!, upvoteCount: data.upvoteCount! }
              : c,
          ),
        );
        setNotice(
          data.upvoted
            ? `Upvoted ${projectName}.`
            : `Removed thumbs-up for ${projectName}.`,
        );
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not update vote.");
    }
  }

  function openBoardContextMenu(
    event: MouseEvent<HTMLDivElement>,
    project: Project,
  ) {
    event.preventDefault();
    const x = Math.min(event.clientX, window.innerWidth - 180);
    const y = Math.min(event.clientY, window.innerHeight - 72);
    setBoardContextMenu({ project, x: Math.max(8, x), y: Math.max(8, y) });
  }

  function confirmDeleteFromBoard() {
    if (!pendingBoardDelete) return;
    const target = pendingBoardDelete;
    setState((s) => removeFromBoard(s, target.id));
    setPendingBoardDelete(null);
    setNotice(
      state.saved.includes(target.id)
        ? `Removed ${target.name} from your board. Kept in Saved library.`
        : `Removed ${target.name} from your board.`,
    );
  }

  function updateNoteMetaPrefs(patch: Partial<NoteMetaPreferences>) {
    setNoteMetaPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(noteMetaPrefsStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors in restricted browsing modes.
      }
      return next;
    });
  }

  function submit(event?: FormEvent, text = prompt) {
    event?.preventDefault();
    if (!text.trim() || !ready) return;
    setState((s) => addBoardNote(s, text));
    setPrompt("");
    setView("workspace");
    setNotice(
      syncMeta.signedIn
        ? "Note saved to your private synced board."
        : "Note saved privately on this device.",
    );
  }

  async function runBackgroundLicenseCheck(
    project: Project,
    targetBoardId?: string | null,
    options: { force?: boolean } = {},
  ) {
    const isPrivateConnected =
      (project as Partial<ConnectedProject>).connected === true &&
      (project as Partial<ConnectedProject>).forgeVisibility === "private";

    // Never call public /api/inspect or shared cache for private repos
    if (isPrivateConnected) {
      const entry = buildLicenseReportEntry(project);
      setState((s) => upsertBoardLicensingEntry(s, entry, targetBoardId));
      return;
    }

    if (!isGitHubRepoProject(project)) {
      const entry = buildLicenseReportEntry(project, {
        status: "unsupported-host",
      });
      setState((s) => upsertBoardLicensingEntry(s, entry, targetBoardId));
      return;
    }

    // Reuse existing commit-pinned evidence unless an explicit retry was requested
    if (!options.force && project.evidence?.revision) {
      const entry = buildLicenseReportEntry(project, {
        evidence: project.evidence,
      });
      setState((s) => upsertBoardLicensingEntry(s, entry, targetBoardId));
      return;
    }

    // Set checking state immediately without blocking UI
    setState((s) =>
      upsertBoardLicensingEntry(
        s,
        buildLicenseReportEntry(project, { status: "checking" }),
        targetBoardId,
      ),
    );

    try {
      const response = await fetch(
        `/api/inspect?repo=${encodeURIComponent(project.repo)}`,
      );
      const payload = (await response.json().catch(() => ({}))) as Partial<Project> & {
        error?: string;
        retryAt?: string;
      };
      if (!response.ok) {
        const status =
          response.status === 401
            ? "auth-required"
            : response.status === 429
              ? "rate-limited"
              : "failed";
        const entry = buildLicenseReportEntry(project, {
          status,
          error:
            payload.error ||
            (response.status === 401
              ? "Sign in to inspect sources."
              : `License inspection returned HTTP ${response.status}.`),
          retryAt: payload.retryAt,
        });
        setState((s) => upsertBoardLicensingEntry(s, entry, targetBoardId));
        return;
      }

      const enhanced: Project = {
        ...project,
        repo: payload.repo || project.repo,
        source: payload.source || project.source,
        requestedRepo: payload.requestedRepo ?? project.requestedRepo,
        archived: payload.archived ?? project.archived,
        fork: payload.fork ?? project.fork,
        evidence: payload.evidence ?? project.evidence,
        license: payload.evidence?.license ?? payload.license ?? project.license,
      };
      const entry = buildLicenseReportEntry(enhanced, {
        evidence: enhanced.evidence,
      });
      setState((s) => {
        const registered =
          (project as Partial<ConnectedProject>).connected === true
            ? s
            : registerProjects(s, [enhanced]);
        return upsertBoardLicensingEntry(registered, entry, targetBoardId);
      });
    } catch {
      const entry = buildLicenseReportEntry(project, {
        status: "failed",
        error: "Could not reach the licensing inspector right now. Try again.",
      });
      setState((s) => upsertBoardLicensingEntry(s, entry, targetBoardId));
    }
  }

  function openWorkspace() {
    setView("workspace");
  }

  function searchIdea(text: string) {
    setIdeaSearchContext(text);
    setQuery(text.slice(0, 600));
    setSubmittedQuery(text.slice(0, 600));
    setCategory("Everything");
    setSubcategory("");
    setView("explore");
  }

  function thumbnailRequestUrl(project: Project) {
    const params = new URLSearchParams({ repo: project.repo });
    return `/api/thumbnail?${params}`;
  }

  const previewCandidates = isInitialExploreOverview
    ? initialExploreShelves.flatMap((shelf) => shelf.projects)
    : displayedResults;

  // Load nearby cards in order, with one lookup at a time and a page budget.
  useEffect(() => {
    if (!ready || view === "workspace" || discovery.loading) return;
    const eligible = new Map(previewCandidates
      .filter((p) => isGitHubRepoProject(p) && !p.thumbnail)
      .map((p) => [p.id, p]));
    if (!eligible.size) return;

    const abort = new AbortController();
    const pending = new Set<string>();
    let running = false;
    let stopped = false;
    let requests = 0;
    const requestLimit = 10;

    async function drain() {
      if (running || stopped) return;
      running = true;
      try {
        for (const id of pending) {
          if (stopped || requests >= requestLimit) break;
          pending.delete(id);
          const project = eligible.get(id);
          if (!project || attemptedPreviews.current.has(id)) continue;

          requests++;
          try {
            const response = await fetch(`${thumbnailRequestUrl(project)}&auto=1`, {
              signal: abort.signal,
            });
            if (response.status === 429 || response.status === 401) {
              stopped = true;
              break;
            }
            if (!response.ok) continue;

            const { thumbnail } = await response.json() as {
              thumbnail?: Project["thumbnail"];
            };
            if (abort.signal.aborted) break;
            attemptedPreviews.current.add(id);
            setAttemptedPreviewIds((prev) =>
              prev.includes(id) ? prev : [...prev, id],
            );
            if (thumbnail) {
              setState((state) =>
                registerProjects(state, [{ ...project, thumbnail }]),
              );
            }
          } catch {
            if (abort.signal.aborted) break;
          }
        }
      } finally {
        running = false;
      }
    }

    const observer = typeof IntersectionObserver === "function"
      ? new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            observer?.unobserve(entry.target);
            const id = entry.target.getAttribute("data-preview-project");
            if (id) pending.add(id);
          }
          void drain();
        }, { rootMargin: "180px 0px" })
      : null;

    if (observer) {
      for (const card of document.querySelectorAll("[data-preview-project]")) {
        const id = card.getAttribute("data-preview-project");
        if (id && eligible.has(id) && !attemptedPreviews.current.has(id)) {
          observer.observe(card);
        }
      }
    } else {
      for (const id of [...eligible.keys()].slice(0, 6)) pending.add(id);
      void drain();
    }

    return () => {
      stopped = true;
      observer?.disconnect();
      abort.abort();
    };
    // Only re-run when the displayed project identities change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, view, discovery.loading, previewCandidates.map((p) => p.id).join(",")]);

  async function loadPreviews() {
    if (previewBusy.current) return;
    const candidates = results
      .filter(
        (p) =>
          isGitHubRepoProject(p) &&
          !p.thumbnail &&
          !attemptedPreviews.current.has(p.id),
      )
      .slice(0, 6);
    previewBusy.current = true;
    setPreviewsLoading(true);
    let found = 0;
    let failure = "";
    for (const project of candidates) {
      try {
        const response = await fetch(thumbnailRequestUrl(project));
        const payload = (await response.json()) as {
          error?: string;
          thumbnail?: Project["thumbnail"];
        };
        if (!response.ok) {
          failure =
            payload.error || "Project previews are resting. Try again later.";
          break;
        }
        attemptedPreviews.current.add(project.id);
        setAttemptedPreviewIds((prev) =>
          prev.includes(project.id) ? prev : [...prev, project.id],
        );
        if (payload.thumbnail) {
          found++;
          setState((s) =>
            registerProjects(s, [{ ...project, thumbnail: payload.thumbnail }]),
          );
        }
      } catch {
        failure = "Preview images couldn’t be checked right now.";
        break;
      }
    }
    if (failure) setNotice(failure);
    else if (candidates.length) {
      setNotice(
        found
          ? `Found ${found} documentation preview${found === 1 ? "" : "s"}.`
          : "No documentation preview found for these projects; illustrations remain as fallbacks.",
      );
    }
    previewBusy.current = false;
    setPreviewsLoading(false);
  }

  async function inspectSource() {
    if (!detail || inspecting) return;
    const chosen = detail;
    setInspecting(true);
    setInspectionError("");
    try {
      const response = await fetch(
        `/api/inspect?repo=${encodeURIComponent(chosen.repo)}`,
      );
      const payload = (await response.json()) as Project & {
        error?: string;
        retryAt?: string;
      };
      if (!response.ok) {
        throw new Error(
          [
            payload.error || "Source inspection is unavailable.",
            payload.retryAt &&
              `Try again at ${new Date(payload.retryAt).toLocaleTimeString()}.`,
          ]
            .filter(Boolean)
            .join(" "),
        );
      }
      const enhanced: Project = {
        ...chosen,
        repo: payload.repo || chosen.repo,
        source: payload.source || chosen.source,
        requestedRepo: payload.requestedRepo ?? chosen.requestedRepo,
        archived: payload.archived ?? chosen.archived,
        fork: payload.fork ?? chosen.fork,
        evidence: payload.evidence,
        license: payload.license,
        defaultBranch: payload.defaultBranch,
        thumbnail: payload.thumbnail ?? chosen.thumbnail,
      };
      setState((s) => registerProjects(s, [enhanced]));
      setDetail((current) => (current?.id === chosen.id ? enhanced : current));
    } catch (error) {
      setInspectionError(
        error instanceof Error
          ? error.message
          : "Source inspection couldn’t be reached.",
      );
    } finally {
      setInspecting(false);
    }
  }

  function openAudioSynthStudio(project?: Project) {
    const target = project ?? canonicalAudioSynthProject;
    setState((s) => {
      const next = registerProjects(s, [target]);
      return next.selected.includes(target.id)
        ? next
        : { ...next, selected: [...next.selected, target.id].slice(0, 100) };
    });
    setAudioSynthStudioRequested(true);
    setView("workspace");
    setOpenAudioSynthStudioNonce((n) => n + 1);
  }

  function reopenSavedAudioSynthRemix(id: string) {
    setAudioSynthStudioRequested(true);
    setView("workspace");
    setOpenAudioSynthRequest((prev) => ({
      id,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }

  async function downloadSavedAudioSynthRemix(remix: AudioSynthRemix) {
    setDownloadingAudioSynthId(remix.id);
    try {
      const html = await renderAudioSynthHtml(remix.config);
      downloadWorkspaceFile(
        new Blob([html], { type: "text/html" }),
        audioSynthFilename(remix.name),
      );
      setNotice(
        `Downloaded ${remix.name} as a standalone offline HTML synthesizer.`,
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Couldn’t download the AudioSynth HTML right now.",
      );
    } finally {
      setDownloadingAudioSynthId("");
    }
  }

  function reopenSavedRemix(id: string) {
    setStudioRequested(true);
    setView("workspace");
    setOpenRemixRequest((prev) => ({ id, nonce: (prev?.nonce ?? 0) + 1 }));
  }

  function downloadSavedRemix(remix: LedRemix) {
    downloadWorkspaceFile(
      new Blob([exportLedRemix(remix.name, remix.colors, remix.sources ?? [])], {
        type: "text/html",
      }),
      remixFilename(remix.name),
    );
    setNotice(`Downloaded ${remix.name} as a standalone HTML simulation.`);
  }

  function workspaceSnapshot() {
    return {
      ...state,
      remixes: savedRemixes,
      audioSynthRemixes: savedAudioSynthRemixes,
      exportedAt: new Date().toISOString(),
      sources: selected.map((p) => ({
        name: p.name,
        url: p.source,
        ...(p.evidence?.revision ? { revision: p.evidence.revision } : {}),
        license: p.evidence?.license ?? p.license ?? null,
      })),
      note: "Browser-local source board and remix settings. No upstream source code or generated application is included.",
    };
  }

  function downloadWorkspaceFile(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportNotes() {
    downloadWorkspaceFile(
      new Blob([JSON.stringify(workspaceSnapshot(), null, 2)], {
        type: "application/json",
      }),
      "open-sorts-board.json",
    );
    setNotice("Board JSON backup downloaded.");
  }

  function exportBrief() {
    downloadWorkspaceFile(
      new Blob([buildWorkspaceBrief(state, projects)], {
        type: "text/markdown;charset=utf-8",
      }),
      "opensorts-source-board.md",
    );
    setNotice("Markdown brief downloaded.");
  }

  function exportCreativeProjectBrief(project: CreativeProject) {
    const slug =
      project.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "creative-project";
    downloadWorkspaceFile(
      new Blob(
        [
          buildCreativeProjectBrief(
            project,
            projects,
            state.savedNotes,
            state.creativeProjects,
          ),
        ],
        {
          type: "text/markdown;charset=utf-8",
        },
      ),
      `${slug}-brief.md`,
    );
    setNotice(`Exported Markdown brief for “${project.title}”.`);
  }

  function exportCreativeProjectJson(project: CreativeProject) {
    const slug = project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "creative-project";
    downloadWorkspaceFile(
      new Blob([JSON.stringify(creativeProjectToPortableDraft(project), null, 2)], {
        type: "application/json",
      }),
      `${slug}-draft.json`,
    );
    setNotice("Private project draft downloaded.");
  }

  async function exportCreativeProjectZip(project: CreativeProject) {
    if (packingWorkspace) return;
    setPackingWorkspace(true);
    try {
      const brief = buildCreativeProjectBrief(
        project,
        projects,
        state.savedNotes,
        state.creativeProjects,
      );
      const slug =
        project.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || "creative-project";
      const { strToU8, zipSync } = await import("fflate");
      const packed = zipSync({
        [`${slug}/PROJECT-BRIEF.md`]: strToU8(brief),
        [`${slug}/creative-project.json`]: strToU8(
          JSON.stringify(project, null, 2),
        ),
        [`${slug}/project-draft.json`]: strToU8(
          JSON.stringify(creativeProjectToPortableDraft(project), null, 2),
        ),
        [`${slug}/README.md`]: strToU8(
          "# OpenSorts Creative Project export\n\nContains your saved board notes, guidelines, goals, milestones, optional requested research prompts, and explicitly selected source references. No upstream repository source code or credentials are included.\n\nRead PROJECT-BRIEF.md for the plan. Import project-draft.json from Creative Projects to start a separate private copy. The original project is not overwritten.\n",
        ),
      });
      downloadWorkspaceFile(
        new Blob([Uint8Array.from(packed)], { type: "application/zip" }),
        `${slug}.zip`,
      );
      setNotice(`Downloaded ZIP for “${project.title}”.`);
    } catch {
      setNotice("Couldn’t create the ZIP right now. You can still export Markdown.");
    } finally {
      setPackingWorkspace(false);
    }
  }

  function handleSaveCreativeProject(options: { asNew?: boolean } = {}) {
    const customTitle = (state.board?.title ?? "").trim();
    if (!customTitle) {
      setNotice("Please give your board a name before saving.");
      return;
    }
    const result = saveCreativeProject(state, {
      title: customTitle,
      asNew: options.asNew,
    });
    if (result.limitExceeded) {
      setNotice(
        result.message ??
          "Workspace limit reached. Export or delete an older project before saving another.",
      );
      return;
    }
    setState(result.state);
    setNotice(
      result.updatedExisting
        ? `Saved changes to “${result.project.title}” in Creative Projects.`
        : `Saved “${result.project.title}” to Creative Projects.`,
    );
  }

  function handleSwitchBoardInPlace(targetProjectId: string) {
    const existing = state.creativeProjects ?? [];
    const target = existing.find((p) => p.id === targetProjectId);
    if (!target) return;
    if (state.board?.linkedProjectId === targetProjectId) return;

    // If the active board is an unlinked draft with pending edits, ask Save / Discard / Cancel explicitly
    const isLinkedToExisting = Boolean(
      state.board?.linkedProjectId &&
        existing.some((p) => p.id === state.board?.linkedProjectId),
    );
    if (!isLinkedToExisting && hasUnsavedBoardChanges(state)) {
      setSwitchDraftTitle((state.board?.title ?? "").trim());
      setSwitchDraftError("");
      setPendingSwitchTargetId(targetProjectId);
      return;
    }

    const res = switchCreativeProjectBoard(state, targetProjectId);
    if (res.switched) {
      setState(res.state);
      setNotice(`Switched to “${target.title}”. Previous board edits preserved.`);
    }
  }

  function handleStartBoardFromDiscovery(project: Project) {
    const res = createBoardFromDiscovery(state, project);
    if (res.limitExceeded) {
      setNotice(
        res.message ??
          "Workspace limit reached. Export or delete an older project before starting a new board.",
      );
      return;
    }
    setState(res.state);
    setDetail(null);
    setView("workspace");
    setNotice(
      `Started new board “${res.creativeProject.title}” with ${project.name}. Checking licensing in the background…`,
    );
    void runBackgroundLicenseCheck(project, res.creativeProject.id);
  }

  function handleReopenCreativeProject(projectId: string) {
    const existing = state.creativeProjects ?? [];
    const target = existing.find((p) => p.id === projectId);
    if (!target) return;
    const isLinkedToExisting = Boolean(
      state.board?.linkedProjectId &&
        existing.some((p) => p.id === state.board?.linkedProjectId),
    );
    if (!isLinkedToExisting && hasUnsavedBoardChanges(state)) {
      setSwitchDraftTitle((state.board?.title ?? "").trim());
      setSwitchDraftError("");
      setPendingSwitchTargetId(projectId);
      return;
    }
    const res = switchCreativeProjectBoard(state, projectId);
    setState(res.switched ? res.state : reopenCreativeProject(state, projectId));
    setView("workspace");
    setNotice(`Opened “${target.title}” on Source Board.`);
  }

  async function exportStarterZip() {
    if (packingWorkspace) return;
    setPackingWorkspace(true);
    try {
      const brief = buildWorkspaceBrief(state, projects);
      const snapshot = JSON.stringify(workspaceSnapshot(), null, 2);
      const { strToU8, zipSync } = await import("fflate");
      const packed = zipSync({
        "opensorts-board/PROJECT-BRIEF.md": strToU8(brief),
        "opensorts-board/workspace.json": strToU8(snapshot),
        "opensorts-board/README.md": strToU8(
          "# OpenSorts local source board export\n\nUnzip into a folder you control. PROJECT-BRIEF.md holds your board notes, explicitly selected project references, and any recorded commit-pinned license evidence for human review. workspace.json backs up your browser-local board and remix settings. This bundle contains no repository source code, does not establish legal reuse permission, and includes no credentials.\n",
        ),
      });
      downloadWorkspaceFile(
        new Blob([Uint8Array.from(packed)], { type: "application/zip" }),
        "opensorts-board.zip",
      );
      setNotice("Portable ZIP downloaded.");
    } catch {
      setNotice(
        "Couldn’t create the ZIP. You can still download the Markdown brief or JSON backup.",
      );
    } finally {
      setPackingWorkspace(false);
    }
  }

  function addVerifiedShortlistProjects(verified: Project[]) {
    if (!verified.length) return;
    setState((s) => {
      const next = registerProjects(s, verified);
      const selectedIds = Array.from(
        new Set([...next.selected, ...verified.map((project) => project.id)]),
      ).slice(0, 100);
      return { ...next, selected: selectedIds };
    });
    setNotice(
      `Added ${verified.length} verified project${verified.length === 1 ? "" : "s"} to your board.`,
    );
  }

  const showLedPilot = view === "workspace" && studioRequested;
  const showAudioSynthStudio = view === "workspace" && audioSynthStudioRequested;

  function renderProjectCard(p: Project, index: number, keySuffix = "") {
    const isSaved = state.saved.includes(p.id);
    const isSelected = state.selected.includes(p.id);
    const communityMatch = communityCards.find((c) => c.id === p.id);
    const isCommunityUpvoted = Boolean(communityMatch?.viewerUpvoted);
    const isLocallyUpvoted = upvotedIds.includes(p.id);
    const isUpvoted = isLocallyUpvoted || isCommunityUpvoted;
    return (
      <article className="project-card" data-preview-project={p.id} key={`${p.id}${keySuffix}`}>
        <div className="card-image">
          <button
            type="button"
            className="art-button"
            onClick={() => setDetail(p)}
            aria-label={`Inspect ${p.name}`}
          >
            <ProjectVisual project={p} priority={index < 3} />
          </button>
          <span className="image-tag">{categoryLabel(p.category)}</span>
          <div className="card-corner-actions">
            <button
              type="button"
              className={`upvote-button ${isUpvoted ? "upvoted" : ""}`}
              aria-pressed={isUpvoted}
              aria-label={`${isUpvoted ? "Remove thumbs-up for" : "Give thumbs-up to"} ${p.name}`}
              title={
                isCommunityUpvoted
                  ? "Upvoted with your signed-in account (click to remove)"
                  : isUpvoted
                    ? "Upvoted locally (saved only in this browser — no global votes)"
                    : "Upvote locally to boost in your browser (not a global vote)"
              }
              onClick={() => {
                if (isCommunityUpvoted && !isLocallyUpvoted) {
                  void handleToggleCommunityVote(p.id, p.name);
                } else {
                  handleLocalUpvote(p);
                }
              }}
            >
              <ThumbsUp
                size={16}
                fill={isUpvoted ? "currentColor" : "none"}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              className={`save-button ${isSaved ? "saved" : ""}`}
              aria-pressed={isSaved}
              aria-label={`${isSaved ? "Remove" : "Save"} ${p.name} ${isSaved ? "from" : "to"} Saved library`}
              onClick={() => toggle(p.id, "saved")}
            >
              <Bookmark
                size={18}
                fill={isSaved ? "currentColor" : "none"}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <div className="card-body">
          <div className="card-title">
            <button type="button" onClick={() => setDetail(p)}>
              <h3>{p.title}</h3>
            </button>
            <ArrowUpRight size={17} aria-hidden="true" />
          </div>

          <p className="card-description">{p.description}</p>

          <div className="editorial-stamps">
            <span className="stamp-pill">{sourceHostLabel(p)}</span>
            {p.vetted && (
              <span
                className="stamp-pill stamp-pill-vetted"
                title={
                  p.editorialSources?.length
                    ? `Editorial signal: ${p.editorialSources.map((s) => s.label).join(", ")} (list metadata only — not repo code license)`
                    : "Vetted canonical open-source repository"
                }
              >
                Vetted
              </span>
            )}
            {p.newcomerFriendly && (
              <span
                className="stamp-pill"
                title="Newcomer / good-first-issue signal from permitted list or repository topics"
              >
                Newcomer-friendly
              </span>
            )}
            {p.healthStatus === "stale" && !p.archived && (
              <span
                className="stamp-pill stamp-pill-warn"
                title="Last repository push was more than 2 years ago"
              >
                Stale (&gt;2y)
              </span>
            )}
            {isUpvoted && (
              <span
                className="stamp-pill stamp-pill-local"
                title="Saved only in this browser — no global voting"
              >
                Upvoted (local)
              </span>
            )}
            <span className="stamp-pill">
              {p.evidence?.licenseStatus === "dual-or-multi-file"
                ? "Dual / multi license"
                : p.evidence?.licenseStatus === "custom-or-unrecognized"
                  ? "Custom license"
                  : (p.evidence?.license ?? p.license ?? "License unreviewed")}
            </span>
            {p.evidence && (
              <span className="stamp-pill stamp-pill-pinned">
                Pinned evidence
              </span>
            )}
            {p.archived && (
              <span className="stamp-pill stamp-pill-warn">Archived</span>
            )}
            {p.fork && <span className="stamp-pill stamp-pill-warn">Fork</span>}
          </div>

          <div className="card-footer">
            <span className="card-slug">
              <span className={`project-dot ${p.art}`} aria-hidden="true" />
              <a
                href={p.source}
                target="_blank"
                rel="noopener noreferrer"
                className="card-source-link"
                title={`Open ${p.repo} at original source`}
              >
                {p.name}
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            </span>
            <div className="card-footer-actions">
              <ShareRepoPopover
                name={p.name}
                repo={p.repo}
                source={p.source}
                description={p.description}
                coverUrl={p.thumbnail?.url}
                compact
                onStatus={(msg) => setNotice(msg)}
              />
              <button
                type="button"
                className={`add-project ${isSelected ? "is-added" : ""}`}
                onClick={() => toggle(p.id, "selected")}
                aria-pressed={isSelected}
                aria-label={`${isSelected ? "Remove" : "Add"} ${p.name} ${isSelected ? "from" : "to"} Source board`}
              >
                {isSelected ? (
                  <Check size={15} aria-hidden="true" />
                ) : (
                  <Plus size={15} aria-hidden="true" />
                )}
                <span>{isSelected ? "On board" : "Add to board"}</span>
              </button>
            </div>
          </div>

          {isSaved && quickNoteProjectId === p.id ? (
            <form
              className="quick-why-capture"
              data-testid="quick-why-capture"
              onSubmit={(e) => {
                e.preventDefault();
                setState((s) =>
                  setSavedProjectNote(s, p.id, {
                    why: quickWhyDraft,
                    role: quickRoleDraft,
                  }),
                );
                setQuickNoteProjectId(null);
                setNotice(`Saved note for ${p.name}.`);
              }}
            >
              <input
                type="text"
                value={quickWhyDraft}
                maxLength={280}
                data-testid="quick-why-input"
                placeholder="What would you use this for? (optional)"
                aria-label={`What would you use ${p.name} for?`}
                onChange={(e) => setQuickWhyDraft(e.target.value)}
                autoFocus
              />
              <div className="quick-why-roles" role="group" aria-label="Source role">
                {(
                  [
                    "inspiration",
                    "starting-point",
                    "design-reference",
                    "investigate",
                  ] as const
                ).map((role) => (
                  <button
                    key={role}
                    type="button"
                    className={`quick-why-role-chip ${quickRoleDraft === role ? "is-selected" : ""}`}
                    aria-pressed={quickRoleDraft === role}
                    data-testid={`quick-role-${role}`}
                    onClick={() =>
                      setQuickRoleDraft((cur) => (cur === role ? null : role))
                    }
                  >
                    {SOURCE_ROLE_LABELS[role]}
                  </button>
                ))}
              </div>
              <div className="quick-why-actions">
                <button
                  type="submit"
                  className="primary-button compact-btn"
                  data-testid="quick-why-save-btn"
                >
                  Save note
                </button>
                <button
                  type="button"
                  className="ghost-button compact-btn"
                  data-testid="quick-why-skip-btn"
                  onClick={() => setQuickNoteProjectId(null)}
                >
                  Skip
                </button>
              </div>
            </form>
          ) : isSaved && (state.savedNotes?.[p.id]?.why || state.savedNotes?.[p.id]?.role) ? (
            <div className="saved-why-row" data-testid="card-saved-why">
              {state.savedNotes?.[p.id]?.role && (
                <span className="stamp-pill stamp-pill-vetted">
                  {SOURCE_ROLE_LABELS[state.savedNotes[p.id]!.role!]}
                </span>
              )}
              {state.savedNotes?.[p.id]?.why && (
                <p className="saved-why-text">{state.savedNotes[p.id]!.why}</p>
              )}
              <button
                type="button"
                className="text-button saved-why-edit-btn"
                onClick={() => {
                  const existing = state.savedNotes?.[p.id];
                  setQuickNoteProjectId(p.id);
                  setQuickWhyDraft(existing?.why ?? "");
                  setQuickRoleDraft(existing?.role ?? null);
                }}
              >
                Edit
              </button>
            </div>
          ) : null}
        </div>
      </article>
    );
  }

  const concealMainGui =
    introPhase === "splash-to-guide" || introPhase === "guide";

  return (
    <>
    <div
      className={`app-shell ${concealMainGui ? "is-concealed" : ""}`}
      aria-hidden={concealMainGui || undefined}
      inert={concealMainGui || undefined}
      data-gui-concealed={concealMainGui ? "true" : "false"}
    >
      <a className="skip-link" href="#main">
        Skip to main content
      </a>

      {/* Desktop Left Navigation Rail */}
      <aside className="sidebar" aria-label="Primary navigation">
        <button
          type="button"
          className="brand"
          onClick={() => setView("explore")}
          aria-label="OpenSorts home"
        >
          <SortMark className="brand-symbol" />
          <span>OpenSorts</span>
        </button>

        <div className="sidebar-section">Navigate</div>
        <nav aria-label="Main views">
          <button
            type="button"
            className={`nav-item ${view === "explore" ? "active" : ""}`}
            aria-current={view === "explore" ? "page" : undefined}
            onClick={() => setView("explore")}
          >
            <Compass size={19} aria-hidden="true" />
            <span>Explore</span>
          </button>
          <button
            type="button"
            className={`nav-item ${view === "workspace" ? "active" : ""}`}
            aria-current={view === "workspace" ? "page" : undefined}
            onClick={openWorkspace}
          >
            <Layers3 size={19} aria-hidden="true" />
            <span>Source board</span>
            {selected.length > 0 && (
              <span className="count">{selected.length}</span>
            )}
          </button>
          <button
            type="button"
            className={`nav-item ${view === "projects" ? "active" : ""}`}
            aria-current={view === "projects" ? "page" : undefined}
            data-testid="nav-creative-projects"
            onClick={() => setView("projects")}
          >
            <FolderKanban size={19} aria-hidden="true" />
            <span>Creative Projects</span>
            {(state.creativeProjects?.length ?? 0) > 0 && (
              <span className="count">{state.creativeProjects?.length}</span>
            )}
          </button>
          <button
            type="button"
            className={`nav-item ${view === "saved" ? "active" : ""}`}
            aria-current={view === "saved" ? "page" : undefined}
            onClick={() => setView("saved")}
          >
            <Bookmark size={19} aria-hidden="true" />
            <span>Saved library</span>
            <span className="count" title="Bookmarked projects">{state.saved.length}</span>
          </button>
        </nav>

        <div className="sidebar-projects">
          <button
            type="button"
            className="sidebar-section-toggle"
            aria-expanded={!sidebarActiveCollapsed}
            onClick={() => setSidebarActiveCollapsed((v) => !v)}
          >
            {sidebarActiveCollapsed ? (
              <ChevronRight size={14} aria-hidden="true" />
            ) : (
              <ChevronDown size={14} aria-hidden="true" />
            )}
            <span>Active Board</span>
            {selected.length > 0 && (
              <span className="count">{selected.length}</span>
            )}
          </button>
          {!sidebarActiveCollapsed &&
            (selected.length ? (
              selected.slice(0, 6).map((p) => (
                <button
                  type="button"
                  className="mini-project"
                  key={p.id}
                  onClick={() => setDetail(p)}
                >
                  <span className={`project-dot ${p.art}`} aria-hidden="true" />
                  <span>{p.name}</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>
              ))
            ) : (
              <p>Select projects in Explore or Saved to collect them here.</p>
            ))}
        </div>

        <div className="sidebar-bottom">
          <ThemeToggle />
          <button
            type="button"
            className="sidebar-utility"
            data-testid="sidebar-sync-btn"
            onClick={() => setSyncDialogOpen(true)}
          >
            <RefreshCw
              size={17}
              className={syncMeta.busy ? "sync-spin" : undefined}
              aria-hidden="true"
            />
            <span>Sync across devices</span>
            {(syncMeta.signedIn || syncMeta.hasConflict) && (
              <i
                className={`sync-dot ${syncMeta.hasConflict ? "is-warn" : "is-ok"}`}
                aria-hidden="true"
              />
            )}
          </button>
          <button
            type="button"
            className="sidebar-utility"
            onClick={replayQuickGuide}
          >
            <BookOpen size={17} aria-hidden="true" />
            <span>Replay quick guide</span>
          </button>
          <button
            type="button"
            className="sidebar-utility"
            onClick={() => setInfo("about")}
          >
            <CircleHelp size={17} aria-hidden="true" />
            <span>How it works</span>
          </button>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <button
            type="button"
            className="topbar-mobile-brand"
            onClick={() => setView("explore")}
            aria-label="OpenSorts home"
          >
            <SortMark className="brand-symbol" />
            <span>OpenSorts</span>
          </button>

          <div className="breadcrumb" aria-label="Current view">
            <span>OpenSorts</span>
            <span aria-hidden="true">/</span>
            <strong>
              {view === "workspace"
                ? "Source board"
                : view === "projects"
                  ? "Creative Projects"
                  : view === "saved"
                    ? "Saved library"
                    : "Explore"}
            </strong>
          </div>

          <div className="top-actions">
            <span
              className="status-chip"
              data-testid="privacy-status-chip"
              title={
                syncMeta.signedIn
                  ? "Private to your account and synced across your devices"
                  : "Private guest drafts stored only in this browser"
              }
            >
              <i aria-hidden="true" />
              {syncMeta.signedIn ? "Private · Synced" : "Private · On this device"}
            </span>
            <button
              type="button"
              className="outline-button compact-btn topbar-signin-btn"
              data-testid="topbar-signin-btn"
              onClick={() => {
                if (syncMeta.signedIn) {
                  setSettingsInitialTab("account");
                  setSettingsOpen(true);
                } else {
                  setSyncDialogOpen(true);
                }
              }}
            >
              <LogIn size={15} aria-hidden="true" />
              <span>{syncMeta.signedIn ? "Account" : "Sign In"}</span>
            </button>
            <div className="options-menu-wrap" ref={optionsMenuRef}>
              <button
                type="button"
                className="outline-button compact-btn options-menu-trigger"
                aria-haspopup="menu"
                aria-expanded={optionsMenuOpen}
                aria-label="Options"
                data-testid="options-menu-btn"
                onClick={() => setOptionsMenuOpen((open) => !open)}
              >
                <span>Options</span>
              </button>
              {optionsMenuOpen && (
                <div
                  className="options-menu-popover"
                  role="menu"
                  aria-label="OpenSorts options"
                  data-testid="options-menu-popover"
                >
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="replay-quick-guide-btn"
                    onClick={replayQuickGuide}
                  >
                    <BookOpen size={15} aria-hidden="true" />
                    <span>Replay quick guide</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="reset-inline-tips-btn"
                    onClick={handleResetTips}
                  >
                    <Lightbulb size={15} aria-hidden="true" />
                    <span>Reset all inline tips</span>
                  </button>
                  <details
                    className="options-subtopics"
                    data-testid="replay-topic-details"
                  >
                    <summary>Replay one help topic</summary>
                    <div className="options-subtopics-list">
                      {CONTEXTUAL_TIP_ORDER.map((tipId) => (
                        <button
                          key={tipId}
                          type="button"
                          role="menuitem"
                          data-testid={`replay-topic-${tipId}`}
                          onClick={() => handleReplaySingleTip(tipId)}
                        >
                          <span>{CONTEXTUAL_TIPS[tipId].title}</span>
                        </button>
                      ))}
                    </div>
                  </details>
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="options-sync-btn"
                    onClick={() => {
                      setOptionsMenuOpen(false);
                      setSyncDialogOpen(true);
                    }}
                  >
                    <RefreshCw size={15} aria-hidden="true" />
                    <span>Sync across devices</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="options-licensing-btn"
                    onClick={() => {
                      setOptionsMenuOpen(false);
                      setLicensingDialogTarget({ kind: "active" });
                    }}
                  >
                    <Scale size={15} aria-hidden="true" />
                    <span>Licensing details &amp; shortlist</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOptionsMenuOpen(false);
                      setInfo("about");
                    }}
                  >
                    <CircleHelp size={15} aria-hidden="true" />
                    <span>How it works</span>
                  </button>
                </div>
              )}
            </div>
            <DelayedTooltip label="Settings" align="right">
              {(tipProps) => (
                <button
                  type="button"
                  className="outline-button compact-btn settings-gear-btn"
                  aria-label="Settings"
                  data-testid="topbar-settings-btn"
                  onClick={() => {
                    setSettingsInitialTab("theme");
                    setSettingsOpen(true);
                  }}
                  {...tipProps}
                >
                  <Settings size={17} aria-hidden="true" />
                </button>
              )}
            </DelayedTooltip>
          </div>
        </header>

        <main id="main">
          {warning && (
            <div className="storage-warning" role="status">
              <span>{warning}</span>
              <button type="button" onClick={exportNotes}>
                Export backup
              </button>
            </div>
          )}

          {/* Preserved contextual remix studios (only visible when relevant) */}
          <div hidden={!showLedPilot}>
            <LedPilot
              selectedSources={toRemixSources(selected)}
              openRemixRequest={openRemixRequest}
              onRemixesChange={setSavedRemixes}
            />
          </div>
          <div hidden={!showAudioSynthStudio}>
            <AudioSynthRemixStudio
              visible={showAudioSynthStudio}
              openRemixRequest={openAudioSynthRequest}
              openStudioNonce={openAudioSynthStudioNonce}
              onRemixesChange={setSavedAudioSynthRemixes}
            />
          </div>

          {view === "workspace" ? (
            <ActiveBoardWorkspace
              state={state}
              ready={ready}
              selected={selected}
              projects={projects}
              activeBoardCollapsed={activeBoardCollapsed}
              onToggleActiveBoardCollapsed={() =>
                setActiveBoardCollapsed((v) => !v)
              }
              hasUnsavedChanges={hasUnsavedBoardChanges(state)}
              linkedProjectTitle={
                state.board?.linkedProjectId
                  ? ((state.creativeProjects ?? []).find(
                      (cp) => cp.id === state.board?.linkedProjectId,
                    )?.title ?? null)
                  : null
              }
              prompt={prompt}
              onPromptChange={(value) => {
                setPrompt(value);
                triggerTutorialTip("planning-flow");
              }}
              onSubmitNote={submit}
              onUpdateBoard={(patch) =>
                setState((s) => updateBoardDetails(s, patch))
              }
              onSaveProject={handleSaveCreativeProject}
              onSwitchBoard={handleSwitchBoardInPlace}
              onOpenConnectProject={() => {
                setEditingConnected(null);
                setConnectDialogOpen(true);
              }}
              onOpenExportDialog={() => setExportDialogTarget({ kind: "active" })}
              onExplore={() => setView("explore")}
              onOpenCreativeProjects={() => setView("projects")}
              onInspectProject={(p) => setDetail(p)}
              onSearchIdea={searchIdea}
              onRequestDeleteFromBoard={(p) => setPendingBoardDelete(p)}
              onOpenBoardContextMenu={openBoardContextMenu}
              onKeyboardContextMenu={(p, rect) =>
                setBoardContextMenu({
                  project: p,
                  x: Math.max(
                    8,
                    Math.min(rect.right - 140, window.innerWidth - 180),
                  ),
                  y: Math.max(
                    8,
                    Math.min(rect.bottom, window.innerHeight - 72),
                  ),
                })
              }
              onClearNotes={() => setInfo("reset")}
              categoryLabel={categoryLabel}
              ideaStartingPoint={ideaStartingPoint}
              noteMetaPrefs={noteMetaPrefs}
              onChangeNoteMetaPrefs={updateNoteMetaPrefs}
              onOpenLicensingDetails={() =>
                setLicensingDialogTarget({ kind: "active" })
              }
              onOpenLinkRepo={
                state.board?.linkedProjectId
                  ? () =>
                      setPublishDialog({
                        mode: "link-repo",
                        projectId: state.board!.linkedProjectId!,
                      })
                  : undefined
              }
              onOpenPublishCard={
                state.board?.linkedProjectId
                  ? () =>
                      setPublishDialog({
                        mode: "publish",
                        projectId: state.board!.linkedProjectId!,
                      })
                  : undefined
              }
              signedIn={syncMeta.signedIn}
              dismissedTips={dismissedTips}
              onDismissTip={handleDismissTip}
              onSaveSeparateIdea={(opts) => {
                const res = createSeparateIdea(state, opts);
                if (res.limitExceeded) {
                  const message =
                    res.message ??
                    "Workspace limit reached. Export or delete an older project first.";
                  setNotice(message);
                  return { ok: false, message };
                }
                setState(res.state);
                setNotice(
                  res.linkedBack
                    ? `Saved separate idea “${res.project.title}” and linked it under Related ideas.`
                    : `Saved separate idea “${res.project.title}” to Creative Projects.`,
                );
                return { ok: true };
              }}
              onToggleRelatedProject={(targetId) => {
                const currentId = state.board?.linkedProjectId;
                if (!currentId) return;
                setState((s) =>
                  toggleRelatedCreativeProject(s, currentId, targetId),
                );
                setNotice("Updated Related ideas.");
              }}
            />
          ) : view === "projects" ? (
            <CreativeProjectsView
              creativeProjects={state.creativeProjects ?? []}
              activeLinkedId={state.board?.linkedProjectId ?? null}
              projects={projects}
              savedNotes={state.savedNotes}
              onReopen={handleReopenCreativeProject}
              onRename={(id, title) => {
                setState((s) => renameCreativeProject(s, id, title));
                setNotice(`Renamed project to “${title}”.`);
              }}
              onDuplicate={(cp) => {
                const existing = state.creativeProjects ?? [];
                if (existing.length >= MAX_CREATIVE_PROJECTS) {
                  setNotice(
                    `This workspace already has ${MAX_CREATIVE_PROJECTS} saved Creative Projects (the maximum). Export or delete one before duplicating.`,
                  );
                  return;
                }
                const now = new Date().toISOString();
                const copy: CreativeProject = {
                  ...cp,
                  id: createPrefixedId("cp", 12),
                  title: `${cp.title} (copy)`.slice(0, 120),
                  createdAt: now,
                  updatedAt: now,
                  revision: 1,
                };
                const candidateState: WorkspaceState = {
                  ...state,
                  creativeProjects: [copy, ...existing],
                };
                const limit = checkWorkspaceLimits(candidateState);
                if (!limit.ok) {
                  setNotice(limit.message);
                  return;
                }
                setState(candidateState);
                setNotice(`Duplicated “${cp.title}”.`);
              }}
              onDelete={(cp) => {
                if (
                  window.confirm(
                    `Delete saved Creative Project “${cp.title}”? Your Saved Library bookmarks will stay safe.`,
                  )
                ) {
                  setState((s) => deleteCreativeProject(s, cp.id));
                  setNotice(`Deleted “${cp.title}” from Creative Projects.`);
                }
              }}
              onOpenExportBrief={(cp) =>
                setExportDialogTarget({ kind: "project", project: cp })
              }
              onCopyResumeBrief={(cp) => {
                const text = buildCreativeProjectResumeBrief(
                  cp,
                  projects,
                  state.savedNotes,
                  state.creativeProjects,
                );
                const done = () =>
                  setNotice(`Copied resume brief for “${cp.title}”.`);
                if (navigator.clipboard?.writeText) {
                  void navigator.clipboard
                    .writeText(text)
                    .then(done)
                    .catch(() => {
                      setExportDialogTarget({ kind: "project", project: cp });
                      setNotice("Opened export preview so you can copy the resume brief.");
                    });
                } else {
                  setExportDialogTarget({ kind: "project", project: cp });
                  setNotice("Opened export preview so you can copy the resume brief.");
                }
              }}
              onViewLicensing={(cp) =>
                setLicensingDialogTarget({ kind: "project", projectId: cp.id })
              }
              onLinkOutcomeRepo={(cp) =>
                setPublishDialog({ mode: "link-repo", projectId: cp.id })
              }
              onPublishCard={(cp) =>
                setPublishDialog({ mode: "publish", projectId: cp.id })
              }
              onExploreToStartBoard={() => setView("explore")}
              onConnectProject={() => {
                setEditingConnected(null);
                setConnectDialogOpen(true);
              }}
              onImportPortableDraft={(rawJson) => {
                const parsed = parsePortableDraftJson(rawJson, projects);
                if (!parsed.ok) {
                  return { ok: false, message: parsed.error };
                }
                const applied = appendPrivateDraftToWorkspace(state, parsed.draft, {
                  openOnBoard: true,
                });
                if (applied.limitExceeded) {
                  const message =
                    applied.message ??
                    "Workspace limit reached. Export or delete an older project before importing.";
                  setNotice(message);
                  return { ok: false, message };
                }
                setState(applied.state);
                setView("workspace");
                setNotice(
                  `Imported private draft “${applied.project.title}” (${applied.project.selected.length} source${applied.project.selected.length === 1 ? "" : "s"}).`,
                );
                if (parsed.ignoredSourceIds.length > 0) {
                  const count = parsed.ignoredSourceIds.length;
                  setNotice(
                    `Imported private draft “${applied.project.title}”. ${count} source ${count === 1 ? "reference was" : "references were"} unavailable in this workspace. See the Markdown brief for the source links.`,
                  );
                }
                return { ok: true, message: "Imported." };
              }}
            />
          ) : (
            <section
              aria-label={view === "saved" ? "Saved library" : "Explore projects"}
            >
              <header className="compact-view-header">
                <div className="heading-with-info">
                  <h1 className="section-primary-heading">
                    {view === "saved" ? (
                      <>
                        Saved <em>Library.</em>
                      </>
                    ) : (
                      <>
                        Explore<em>.</em>
                      </>
                    )}
                  </h1>
                  <InfoPopover
                    label={
                      view === "saved"
                        ? "About Saved Library"
                        : "About Explore"
                    }
                    content={
                      view === "saved" ? SAVED_INTRO_COPY : EXPLORE_INTRO_COPY
                    }
                    align="left"
                    testId={
                      view === "saved"
                        ? "saved-heading-info"
                        : "explore-heading-info"
                    }
                  />
                </div>
                <div
                  className="compact-search-icon-bar"
                  role="toolbar"
                  aria-label="Search and filter controls"
                  data-testid="search-icon-toolbar"
                >
                  <DelayedTooltip
                    label={view === "saved" ? "Explore more" : "Explore overview"}
                    align="center"
                  >
                    {(tipProps) => (
                      <button
                        type="button"
                        className="outline-button compact-icon-btn"
                        aria-label={view === "saved" ? "Explore more" : "Explore overview"}
                        data-testid="toolbar-explore-more-btn"
                        onClick={() => {
                          if (view === "saved") {
                            setView("explore");
                          } else {
                            resetAllFilters();
                            setQuery("");
                            setSubmittedQuery("");
                            setLocalPage(1);
                          }
                        }}
                        {...tipProps}
                      >
                        <Compass size={17} aria-hidden="true" />
                      </button>
                    )}
                  </DelayedTooltip>

                  <DelayedTooltip label="Liked by me" align="center">
                    {(tipProps) => (
                      <button
                        type="button"
                        className={`outline-button compact-icon-btn liked-filter-button ${likedOnly ? "is-active" : ""}`}
                        data-testid="liked-by-me-filter"
                        aria-pressed={likedOnly}
                        aria-label={`Liked by me${likedCount > 0 ? ` (${likedCount})` : ""}`}
                        onClick={() => setLikedOnly((on) => !on)}
                        {...tipProps}
                      >
                        <ThumbsUp
                          size={16}
                          fill={likedOnly ? "currentColor" : "none"}
                          aria-hidden="true"
                        />
                        {likedCount > 0 && (
                          <span className="icon-count-badge">{likedCount}</span>
                        )}
                      </button>
                    )}
                  </DelayedTooltip>

                  <DelayedTooltip label="Filters" align="center">
                    {(tipProps) => (
                      <button
                        type="button"
                        className={`outline-button compact-icon-btn ${filtersOpen || activeFilterCount > 0 ? "is-active" : ""}`}
                        aria-expanded={filtersOpen}
                        aria-controls="filters-drawer"
                        aria-label={`Filters${activeFilterCount > 0 ? ` (${activeFilterCount} active)` : ""}`}
                        data-testid="toolbar-filters-btn"
                        onClick={() => {
                          setFiltersOpen((open) => !open);
                          triggerTutorialTip("search-filters");
                        }}
                        {...tipProps}
                      >
                        <SlidersHorizontal size={16} aria-hidden="true" />
                        {activeFilterCount > 0 && (
                          <span className="icon-count-badge">
                            {activeFilterCount}
                          </span>
                        )}
                      </button>
                    )}
                  </DelayedTooltip>

                  {view === "explore" && (
                    <DelayedTooltip label="Community lists & links" align="right">
                      {(tipProps) => (
                        <button
                          type="button"
                          className="outline-button compact-icon-btn"
                          aria-label="Community lists & links"
                          data-testid="open-community-leads-btn"
                          onClick={() => setCommunityLeadsOpen(true)}
                          {...tipProps}
                        >
                          <ExternalLink size={16} aria-hidden="true" />
                        </button>
                      )}
                    </DelayedTooltip>
                  )}
                </div>
              </header>

              <ContextualTip
                id={view === "saved" ? "saved-intro" : "explore-intro"}
                className="explore-save-tip"
                dismissed={dismissedTips.has(
                  view === "saved" ? "saved-intro" : "explore-intro",
                )}
                onDismiss={handleDismissTip}
              />

              {/* Saved local remixes (only rendered when user has saved remixes) */}
              {view === "saved" && savedRemixes.length > 0 && (
                <section
                  className="saved-remixes"
                  aria-label="Saved LED remixes" hidden
                >
                  <div className="section-heading">
                    <h2>Saved LED simulations</h2>
                    <p>
                      Browser-saved OpenSorts simulations (no upstream code).
                      Reopen or download standalone HTML.
                    </p>
                  </div>
                  <div className="saved-remix-list">
                    {savedRemixes.map((remix) => (
                      <article className="saved-remix-card" key={remix.id}>
                        <div className="saved-remix-head">
                          <strong>{remix.name}</strong>
                          <span
                            className="saved-remix-swatches"
                            aria-label={`Colors: ${remix.colors.join(" and ")}`}
                          >
                            {remix.colors.map((color) => (
                              <i
                                key={color}
                                style={{ backgroundColor: ledPalette[color] }}
                                title={color}
                              />
                            ))}
                          </span>
                        </div>
                        <p className="saved-remix-meta">
                          {remix.colors.join(" and ")}
                          {remix.sources?.length
                            ? ` · Sources: ${remix.sources.map((s) => s.name).join(", ")}`
                            : ""}
                        </p>
                        <div className="saved-remix-actions">
                          <button
                            type="button"
                            className="primary-button"
                            onClick={() => reopenSavedRemix(remix.id)}
                          >
                            Reopen
                          </button>
                          <button
                            type="button"
                            className="outline-button"
                            onClick={() => downloadSavedRemix(remix)}
                          >
                            <Download size={15} aria-hidden="true" />
                            HTML
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {view === "saved" && savedAudioSynthRemixes.length > 0 && (
                <section
                  className="saved-remixes"
                  aria-label="Saved AudioSynth remixes" hidden
                >
                  <div className="section-heading">
                    <h2>Saved AudioSynth remixes</h2>
                    <p>
                      Pinned MIT upstream code from{" "}
                      <code>{canonicalAudioSynthFoundation.repo}</code>.
                    </p>
                  </div>
                  <div className="saved-remix-list">
                    {savedAudioSynthRemixes.map((remix) => (
                      <article className="saved-remix-card" key={remix.id}>
                        <div className="saved-remix-head">
                          <strong>{remix.name}</strong>
                          <span className="audiosynth-badge">
                            {remix.license}
                          </span>
                        </div>
                        <p className="saved-remix-meta">
                          {formatAudioSynthSummary(remix.config)} ·{" "}
                          <a
                            href={remix.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {remix.repo}
                          </a>{" "}
                          (<code>{remix.revision.slice(0, 10)}</code>)
                        </p>
                        <div className="saved-remix-actions">
                          <button
                            type="button"
                            className="primary-button"
                            onClick={() => reopenSavedAudioSynthRemix(remix.id)}
                          >
                            Reopen
                          </button>
                          <button
                            type="button"
                            className="outline-button"
                            disabled={downloadingAudioSynthId === remix.id}
                            onClick={() =>
                              void downloadSavedAudioSynthRemix(remix)
                            }
                          >
                            <Download size={15} aria-hidden="true" />
                            {downloadingAudioSynthId === remix.id
                              ? "Preparing…"
                              : "Offline HTML"}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* Unified Search, Categories & Collapsible Filters */}
              <div className="search-controls">
                <form
                  className={view === "saved" ? "search-row is-saved-search-row" : "search-row"}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (view === "saved") return;
                    setIdeaSearchContext("");
                    if (query === submittedQuery) discovery.retry();
                    else setSubmittedQuery(query);
                  }}
                >
                  <label className="search-box">
                    <Search size={18} aria-hidden="true" />
                    <input
                      value={view === "saved" ? libraryQuery : query}
                      maxLength={600}
                      onFocus={() => triggerTutorialTip("search-filters")}
                      onChange={(e) =>
                        (view === "saved" ? setLibraryQuery : setQuery)(
                          e.target.value,
                        )
                      }
                      placeholder={
                        view === "saved"
                          ? "Search saved or notes…"
                          : "Search tools or ideas…"
                      }
                      aria-label="Search projects"
                    />
                    {(view === "saved" ? libraryQuery : query) && (
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => {
                          if (view === "saved") setLibraryQuery("");
                          else {
                            setQuery("");
                            setSubmittedQuery("");
                          }
                        }}
                        aria-label="Clear search"
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    )}
                  </label>

                  {view === "explore" && (
                    <button
                      className="primary-button"
                      type="submit"
                      disabled={discovery.loading}
                    >
                      {discovery.loading ? "Searching…" : "Search"}
                    </button>
                  )}

                  {view === "saved" && (
                    <select
                      className="saved-mobile-topic-select"
                      aria-label="Select topic"
                      data-testid="saved-mobile-topic-select"
                      value={category}
                      onChange={(e) => chooseCategory(e.target.value)}
                    >
                      <option value="Everything">Select topic: Everything</option>
                      {taxonomy.map(({ name }) => (
                        <option key={name} value={name}>
                          {categoryLabel(name)}
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => setInfo("categories")}
                  >
                    All topics
                  </button>
                </form>

                <div
                  className={`topics-carousel ${view === "saved" ? "is-saved-carousel" : ""}`}
                >
                  <button
                    type="button"
                    className="icon-circle-button"
                    aria-label="Scroll topics left"
                    aria-controls="project-topics"
                    disabled={!topicEdges.left}
                    onClick={() => scrollTopics(-1)}
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                  <div ref={topicsRow} id="project-topics" className="categories-row" role="group" aria-label="Project topics" onScroll={() => triggerTutorialTip("topics-carousel")}>
                    {["Everything", ...taxonomy.map(({ name }) => name)].map((c) => (
                      <button
                        type="button"
                        key={c}
                        aria-pressed={category === c}
                        className={`category ${category === c ? "selected" : ""}`}
                        onClick={() => chooseCategory(c)}
                      >
                        {categoryLabel(c)}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="icon-circle-button"
                    aria-label="Scroll topics right"
                    aria-controls="project-topics"
                    disabled={!topicEdges.right}
                    onClick={() => scrollTopics(1)}
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>

                {filtersOpen && (
                  <div
                    id="filters-drawer"
                    className="filters-drawer"
                    role="region"
                    aria-label="Search filters"
                  >
                    <div className="facet-grid">
                      {view === "explore" && (
                        <>
                          <label>
                            Host
                            <select
                              aria-label="Project source"
                              value={source}
                              onChange={(e) => {
                                setSource(e.target.value);
                                setLicense("any");
                              }}
                            >
                              <option value="github">GitHub</option>
                              <option value="gitlab">GitLab</option>
                            </select>
                          </label>
                          <label>
                            Reported license
                            <select
                              aria-label="License filter"
                              value={license}
                              disabled={source !== "github"}
                              onChange={(e) => setLicense(e.target.value)}
                            >
                              <option value="any">Any / unreviewed</option>
                              <option value="cc0-1.0">
                                CC0 public-domain dedication
                              </option>
                              <option value="mit">MIT</option>
                              <option value="apache-2.0">Apache 2.0</option>
                              <option value="gpl-3.0">GPL 3.0</option>
                            </select>
                          </label>
                        </>
                      )}

                      <label>
                        Sort by
                        <select
                          aria-label="Sort projects"
                          value={sort}
                          onChange={(e) => setSort(e.target.value)}
                        >
                          <option value="featured">
                            Relevant
                          </option>
                          <option value="stars">Most starred</option>
                          <option value="updated">Recently active</option>
                          <option value="name">Name A–Z (loaded)</option>
                        </select>
                      </label>

                      {chosenCategory && (
                        <label>
                          Subtopic ({categoryLabel(chosenCategory.name)})
                          <select
                            aria-label="Project subcategory"
                            value={subcategory}
                            onChange={(e) => setSubcategory(e.target.value)}
                          >
                            <option value="">All in this topic</option>
                            {chosenCategory.subcategories.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      <label>
                        Platform clues
                        <select
                          aria-label="Platform filter"
                          value={facets.platform}
                          onChange={(e) =>
                            setFacets((f) => ({
                              ...f,
                              platform: e.target.value,
                            }))
                          }
                        >
                          <option value="any">Any / unknown</option>
                          {[
                            "Windows",
                            "Mac",
                            "Linux",
                            "Web",
                            "Mobile",
                            "Hardware",
                          ].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </label>

                      <label>
                        Alternative to
                        <input
                          type="text"
                          aria-label="Replacement filter"
                          value={facets.replaces}
                          onChange={(e) =>
                            setFacets((f) => ({
                              ...f,
                              replaces: e.target.value,
                            }))
                          }
                          placeholder="e.g. Photoshop, Notion"
                          maxLength={80}
                        />
                      </label>
                    </div>

                    <div className="facet-toggles">
                      <label className="check-label">
                        <input
                          type="checkbox"
                          checked={facets.tinkerers}
                          onChange={(e) =>
                            setFacets((f) => ({
                              ...f,
                              tinkerers: e.target.checked,
                            }))
                          }
                        />
                        <span>
                          For tinkerers{" "}
                          <small>(include code libraries &amp; dev tools)</small>
                        </span>
                      </label>

                      <label className="check-label">
                        <input
                          type="checkbox"
                          checked={Boolean(facets.newcomer)}
                          onChange={(e) =>
                            setFacets((f) => ({
                              ...f,
                              newcomer: e.target.checked,
                            }))
                          }
                        />
                        <span>
                          Newcomer-friendly{" "}
                          <small>(good-first-issue signal)</small>
                        </span>
                      </label>

                      <label className="check-label">
                        <input
                          type="checkbox"
                          checked={facets.recent}
                          onChange={(e) =>
                            setFacets((f) => ({
                              ...f,
                              recent: e.target.checked,
                            }))
                          }
                        />
                        <span>Active in past 90 days</span>
                      </label>
                    </div>

                    <div className="filters-footer">
                      <span>
                        {source === "gitlab"
                          ? "GitLab search does not report licenses. Review terms at source."
                          : "Reported licenses and platform clues come from public metadata and need manual review."}
                      </span>
                      <button
                        type="button"
                        className="text-button"
                        onClick={resetAllFilters}
                      >
                        Reset all filters
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="catalog-meta-bar">
                <span>
                  {likedOnly ? (
                    <>
                      <strong>{results.length}</strong> liked{" "}
                      {results.length === 1 ? "project" : "projects"} · showing
                      every project you gave a thumbs-up, including unbookmarked
                      projects and projects outside your current search
                    </>
                  ) : isInitialExploreOverview ? (
                    <>
                      <strong>{initialExploreShownCount}</strong> top picks shown
                      {" · "}up to 5 per category across{" "}
                      <strong>{initialExploreShelves.length}</strong> topics
                    </>
                  ) : (
                    <>
                      <strong>{displayedResults.length}</strong>{" "}
                      {displayedResults.length === 1 ? "project" : "projects"} shown
                      {!isLivePagedMode && results.length > displayedResults.length
                        ? ` of ${results.length}`
                        : ""}
                      {(submittedQuery) &&
                      view === "explore"
                        ? ` for “${submittedQuery}”`
                        : ""}
                      {view === "explore" &&
                      discovery.data &&
                      (discovery.data.hiddenLowQuality ?? 0) +
                        (discovery.data.dedupedCount ?? 0) >
                        0
                        ? ` · ${(discovery.data.hiddenLowQuality ?? 0) + (discovery.data.dedupedCount ?? 0)} duplicates or low-signal repos hidden`
                        : ""}
                    </>
                  )}
                </span>
                <span data-testid="discovery-source-label">
                  {view === "explore" &&
                  discovery.data
                    ? `Live ${source === "gitlab" ? "GitLab" : "GitHub"} search · Page ${currentPageNumber} of ${totalPageCount}`
                    : view === "explore" && discovery.error
                      ? "Live results unavailable · reviewed matches"
                      : "Reviewed projects"}
                </span>
              </div>

              {view === "explore" &&
                !likedOnly &&
                !isInitialExploreOverview && (discovery.loading ||
                  discovery.error ||
                  discovery.data?.incomplete) && (
                  <div
                    className="discovery-status"
                    data-testid="discovery-status"
                    role="status"
                    aria-live="polite"
                  >
                    {discovery.loading ? (
                      <span>Searching public projects…</span>
                    ) : discovery.error ? (
                      <div>
                        <strong>{discovery.error}</strong>
                        {discovery.error.startsWith("Sign in") &&
                          (syncMeta.chatGPT ? (
                            <p>
                              <a
                                href="/signin-with-chatgpt?return_to=/"
                                target="_top"
                              >
                                Sign in to search GitHub and GitLab
                              </a>
                            </p>
                          ) : (
                            <p>
                              Live results require sign-in on this host. Reviewed matches appear below when available.
                            </p>
                          ))}
                        {discovery.retryAt && (
                          <p>
                            Try again after{" "}
                            {new Date(discovery.retryAt).toLocaleTimeString(
                              [],
                              { hour: "numeric", minute: "2-digit" },
                            )}
                            . Reviewed matches appear below when available.
                          </p>
                        )}
                        <div className="discovery-status-actions">
                          <button
                            type="button"
                            className="text-button"
                            onClick={discovery.retry}
                          >
                            Try again <ArrowUpRight size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <span>
                        The upstream forge returned partial results. Try a more
                        specific search.
                      </span>
                    )}
                  </div>
                )}

              {view === "explore" && !likedOnly && communityCards.length > 0 && (
                <section
                  className="explore-shelf community-published-shelf"
                  aria-label="Community published projects"
                  data-testid="community-published-shelf"
                >
                  <header className="explore-shelf-head">
                    <div>
                      <h2>Community published projects</h2>
                      <p>
                        Explicitly published by signed-in OpenSorts creators with
                        verified public repositories. Upvotes (one per signed-in
                        account) and reviews live on each card.
                      </p>
                    </div>
                  </header>
                  <div className="project-grid">
                    {communityCards.map((card) => {
                      const asProject = communityCardToProject(card);
                      return (
                        <article
                          className="project-card community-card"
                          key={card.id}
                          data-testid="community-published-card"
                        >
                          <div className="card-body">
                            <div className="card-title">
                              <button
                                type="button"
                                onClick={() => setDetail(asProject)}
                              >
                                <h3>{card.name}</h3>
                              </button>
                              <ArrowUpRight size={17} aria-hidden="true" />
                            </div>
                            <p className="card-description">{card.description}</p>
                            {card.author && (
                              <button
                                type="button"
                                className="community-author-btn"
                                data-testid="community-author-btn"
                                onClick={() =>
                                  setPublicProfileTarget({
                                    projectId: card.id,
                                    displayName: card.author?.displayName,
                                  })
                                }
                              >
                                {card.author.avatarUrl && (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={card.author.avatarUrl}
                                    alt=""
                                    className="community-author-avatar"
                                    referrerPolicy="no-referrer"
                                  />
                                )}
                                <span>By {card.author.displayName}</span>
                              </button>
                            )}
                            <div className="editorial-stamps">
                              <span className="stamp-pill stamp-pill-private">
                                Community published
                              </span>
                              <span className="stamp-pill">
                                {card.licenseEvidence ? (
                                  <a href={card.licenseEvidence.url} target="_blank" rel="noreferrer">
                                    {card.licenseEvidence.spdx} · Checked {card.licenseEvidence.checkedAt.slice(0, 10)}
                                  </a>
                                ) : "License at source"}
                              </span>
                              <span className="stamp-pill">
                                {card.upvoteCount} upvote
                                {card.upvoteCount === 1 ? "" : "s"}
                              </span>
                              <span className="stamp-pill">
                                {card.reviewCount === 0
                                  ? "No reviews yet"
                                  : `${card.reviewCount} review${card.reviewCount === 1 ? "" : "s"}`}
                              </span>
                            </div>
                            <div className="card-footer">
                              <a
                                href={card.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-button"
                              >
                                Visit project source
                                <ExternalLink size={13} aria-hidden="true" />
                              </a>
                              <button
                                type="button"
                                className="outline-button compact-btn"
                                onClick={() => setDetail(asProject)}
                              >
                                View reviews
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}

              {startingPoint && <StartingPointCard point={startingPoint} />}
              {view === "explore" &&
                category === "Everything" &&
                license === "any" &&
                !subcategory &&
                submittedQuery.trim().split(/\s+/).length >= 12 && (
                  <CapabilityResults
                    query={ideaSearchContext || submittedQuery}
                  />
                )}

              {view === "saved" && state.saved.length > 0 && !likedOnly ? (
                <SavedLibraryView
                  layout={normalizeLibraryLayout(state)}
                  filteredProjects={results}
                  allSavedProjects={projects.filter((p) =>
                    state.saved.includes(p.id),
                  )}
                  selectedIds={state.selected}
                  savedNotes={state.savedNotes}
                  onUpdateSavedNote={(id, patch) => {
                    setState((s) => setSavedProjectNote(s, id, patch));
                    setNotice("Updated saved note.");
                  }}
                  onSetViewMode={(mode) =>
                    setState((s) => setLibraryViewMode(s, mode))
                  }
                  onCreateFolder={(name, initialIds) => {
                    const res = createLibraryFolder(state, name, initialIds);
                    setState(res.state);
                    setNotice(`Created folder “${name}”.`);
                  }}
                  onRenameFolder={(folderId, name) => {
                    setState((s) => renameLibraryFolder(s, folderId, name));
                    setNotice(`Renamed folder to “${name}”.`);
                  }}
                  onDeleteFolder={(folderId) => {
                    const f = normalizeLibraryLayout(state).folders.find(
                      (item) => item.id === folderId,
                    );
                    if (
                      f &&
                      window.confirm(
                        `Delete folder “${f.name}”? Its saved projects will return to your Saved Library root.`,
                      )
                    ) {
                      setState((s) => deleteLibraryFolder(s, folderId));
                      setNotice(
                        `Deleted folder “${f.name}”. Projects kept in Saved Library.`,
                      );
                    }
                  }}
                  onMoveItemToFolder={(itemId, targetFolderId) =>
                    setState((s) =>
                      moveLibraryItemToFolder(s, itemId, targetFolderId),
                    )
                  }
                  onReorderFolders={(from, to) =>
                    setState((s) => reorderLibraryFolders(s, from, to))
                  }
                  onReorderItems={(containerId, from, to) =>
                    setState((s) =>
                      reorderLibraryItems(s, containerId, from, to),
                    )
                  }
                  onGroupIntoNewFolder={(firstId, secondId, folderName) => {
                    const res = groupLibraryItemsIntoFolder(
                      state,
                      firstId,
                      secondId,
                      folderName,
                    );
                    setState(res.state);
                    setNotice(`Grouped projects into folder “${folderName}”.`);
                  }}
                  onInspect={(p) => setDetail(p)}
                  onToggleBoard={(id) => toggle(id, "selected")}
                  onRemoveFromLibrary={(id) => toggle(id, "saved")}
                  onEditConnected={(conn) => {
                    setEditingConnected(conn);
                    setConnectDialogOpen(true);
                  }}
                  onOpenConnectProject={() => {
                    setEditingConnected(null);
                    setConnectDialogOpen(true);
                  }}
                  onShareStatus={(msg) => setNotice(msg)}
                  categoryLabel={categoryLabel}
                  sourceHostLabel={sourceHostLabel}
                />
              ) : isInitialExploreOverview && initialExploreShelves.length > 0 ? (
                <div className="explore-shelves" data-testid="explore-shelves">
                  {initialExploreShelves.map((shelf, shelfIndex) => (
                    <section
                      className="explore-shelf"
                      key={shelf.categoryId}
                      data-category-id={shelf.categoryId}
                      aria-labelledby={`shelf-${shelf.categoryId}`}
                    >
                      <div className="explore-shelf-header">
                        <div>
                          <h2 id={`shelf-${shelf.categoryId}`}>
                            {categoryLabel(shelf.categoryName)}
                          </h2>
                          <p>{shelf.description}</p>
                        </div>
                        <div className="explore-shelf-meta">
                          <span className="shelf-count-pill">
                            Top {shelf.projects.length}
                            {shelf.totalAvailable > shelf.projects.length
                              ? ` of ${shelf.totalAvailable}`
                              : ""}
                          </span>
                          <button
                            type="button"
                            className="text-button"
                            onClick={() => chooseCategory(shelf.categoryName)}
                          >
                            See all
                            <ArrowUpRight size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <div className="project-grid">
                        {shelf.projects.map((p, index) =>
                          renderProjectCard(
                            p,
                            shelfIndex === 0 ? index : 10 + index,
                            `-${shelf.categoryId}`,
                          ),
                        )}
                      </div>
                    </section>
                  ))}
                </div>
              ) : displayedResults.length ? (
                <>
                  {view === "explore" && !likedOnly && chosenCategory && (
                    <div
                      className="explore-shelf-header explore-active-category-header"
                      data-testid="explore-active-category-heading"
                    >
                      <div>
                        <h2>{categoryLabel(chosenCategory.name)}</h2>
                        <p>{chosenCategory.description}</p>
                      </div>
                    </div>
                  )}
                  <div className="project-grid" data-testid="explore-results-grid">
                    {displayedResults.map((p, index) => renderProjectCard(p, index))}
                  </div>
                </>
              ) : likedOnly ||
                (!discovery.loading &&
                  !(
                    view === "explore" &&
                    discovery.error
                  )) ? (
                <div className="empty-state" data-testid="explore-empty-state">
                  {likedOnly ? (
                    <ThumbsUp size={28} aria-hidden="true" />
                  ) : (
                    <Search size={28} aria-hidden="true" />
                  )}
                  <h3>
                    {likedOnly
                      ? "No liked projects yet."
                      : view === "saved" && !state.saved.length
                        ? "Your Saved library is empty."
                        : view === "explore"
                          ? `No live ${source === "gitlab" ? "GitLab" : "GitHub"} results found.`
                          : "No matching projects."}
                  </h3>
                  <p>
                    {likedOnly
                      ? "Click the thumbs-up button on any project card to collect it here — even if you have not bookmarked it."
                      : view === "saved" && !state.saved.length
                        ? "Tap the bookmark on any project in Explore to keep it here."
                        : view === "explore"
                          ? "Try a broader keyword or check Filters."
                          : "Try a broader phrase or check Filters."}
                  </p>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => {
                      if (likedOnly) {
                        setLikedOnly(false);
                      } else if (view === "saved" && !state.saved.length) {
                        setView("explore");
                      } else {
                        resetAllFilters();
                        setQuery("");
                        setSubmittedQuery("");
                        setLocalPage(1);
                      }
                    }}
                  >
                    {likedOnly
                      ? "Show all projects"
                      : view === "saved" && !state.saved.length
                        ? "Explore public projects"
                        : "Reset search & filters"}
                  </button>
                </div>
              ) : null}

              {!isInitialExploreOverview &&
                displayedResults.length > 0 &&
                (!isLivePagedMode || Boolean(discovery.data)) && (
                  <nav
                    className="explore-pagination"
                    data-testid="explore-pagination"
                    aria-label="Search results pagination"
                  >
                    <div className="pagination-summary">
                      {isLivePagedMode && discovery.data ? (
                        <>
                          Page <strong>{currentPageNumber}</strong> of{" "}
                          <strong>{totalPageCount}</strong>
                          {" · "}Showing{" "}
                          <strong>
                            {(currentPageNumber - 1) * perPage + 1}–
                            {(currentPageNumber - 1) * perPage + displayedResults.length}
                          </strong>
                          {discovery.data.total > 0
                            ? ` (live estimate: ${discovery.data.total.toLocaleString()}${discovery.data.total > 1000 ? ", API cap 1,000" : ""})`
                            : ""}
                        </>
                      ) : (
                        <>
                          Showing{" "}
                          <strong>
                            {(safeLocalPage - 1) * perPage + 1}–
                            {Math.min(safeLocalPage * perPage, results.length)}
                          </strong>{" "}
                          of <strong>{results.length}</strong> · Page{" "}
                          <strong>{safeLocalPage}</strong> of{" "}
                          <strong>{localTotalPages}</strong>
                        </>
                      )}
                    </div>

                    <div className="pagination-controls">
                      <button
                        type="button"
                        className="outline-button compact-btn"
                        disabled={
                          currentPageNumber <= 1 ||
                          (isLivePagedMode && discovery.loading)
                        }
                        onClick={() => {
                          if (isLivePagedMode) discovery.goToPage(currentPageNumber - 1);
                          else setLocalPage((p) => Math.max(1, p - 1));
                        }}
                      >
                        <ChevronLeft size={15} aria-hidden="true" />
                        Previous
                      </button>

                      <div className="pagination-pages" role="group" aria-label="Page numbers">
                        {paginationWindow.map((pageNum) => (
                          <button
                            key={pageNum}
                            type="button"
                            className={`pagination-page-btn ${pageNum === currentPageNumber ? "is-current" : ""}`}
                            aria-current={pageNum === currentPageNumber ? "page" : undefined}
                            disabled={isLivePagedMode && discovery.loading}
                            onClick={() => {
                              if (isLivePagedMode) discovery.goToPage(pageNum);
                              else setLocalPage(pageNum);
                            }}
                          >
                            {pageNum}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="outline-button compact-btn"
                        disabled={
                          currentPageNumber >= totalPageCount ||
                          (isLivePagedMode &&
                            (discovery.loading || !discovery.data?.hasMore))
                        }
                        onClick={() => {
                          if (isLivePagedMode) discovery.goToPage(currentPageNumber + 1);
                          else setLocalPage((p) => Math.min(localTotalPages, p + 1));
                        }}
                      >
                        Next
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>

                      <label className="pagination-per-page">
                        <span>Per page</span>
                        <select
                          aria-label="Items per page"
                          value={perPage}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            if (next === 12 || next === 24 || next === 36) {
                              setPerPage(next);
                              setLocalPage(1);
                            }
                          }}
                        >
                          <option value={12}>12</option>
                          <option value={24}>24</option>
                          <option value={36}>36</option>
                        </select>
                      </label>
                    </div>
                  </nav>
                )}

              {results.some(
                (p) =>
                  isGitHubRepoProject(p) &&
                  !p.thumbnail &&
                  !attemptedPreviewIds.includes(p.id),
              ) && (
                <div className="preview-enrichment">
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => void loadPreviews()}
                    disabled={previewsLoading}
                  >
                    {previewsLoading
                      ? "Checking project docs for previews…"
                      : "Load documentation previews (3 at a time)"}
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}
        </main>

        <footer className="page-footer" data-testid="page-footer">
          <span className="page-footer-line">
            OpenSorts <span className="footer-star">✦</span> Browser-local open-source board · Pinned evidence for human review ·{" "}
            <Link href="/legal">Privacy, Terms &amp; Takedown</Link>
          </span>
        </footer>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="mobile-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-nav-item ${view === "explore" ? "active" : ""}`}
          aria-current={view === "explore" ? "page" : undefined}
          onClick={() => setView("explore")}
        >
          <Compass size={20} aria-hidden="true" />
          <span>Explore</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${view === "workspace" ? "active" : ""}`}
          aria-current={view === "workspace" ? "page" : undefined}
          onClick={openWorkspace}
        >
          <Layers3 size={20} aria-hidden="true" />
          <span>Board</span>
          {selected.length > 0 && (
            <span className="mobile-nav-badge">{selected.length}</span>
          )}
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${view === "projects" ? "active" : ""}`}
          aria-current={view === "projects" ? "page" : undefined}
          onClick={() => setView("projects")}
        >
          <FolderKanban size={20} aria-hidden="true" />
          <span>Projects</span>
          {(state.creativeProjects?.length ?? 0) > 0 && (
            <span className="mobile-nav-badge">
              {state.creativeProjects?.length}
            </span>
          )}
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${view === "saved" ? "active" : ""}`}
          aria-current={view === "saved" ? "page" : undefined}
          onClick={() => setView("saved")}
        >
          <Bookmark size={20} aria-hidden="true" />
          <span>Saved</span>
          {state.saved.length > 0 && (
            <span className="mobile-nav-badge">{state.saved.length}</span>
          )}
        </button>
      </nav>

      <div role="status" className={`toast ${notice ? "visible" : ""}`}>
        {notice}
      </div>

      {/* Connect Existing Project Dialog */}
      <ConnectProjectDialog
        open={connectDialogOpen}
        editingProject={editingConnected}
        folders={normalizeLibraryLayout(state).folders}
        introTipDismissed={dismissedTips.has("connect-repo")}
        onDismissTip={handleDismissTip}
        onClose={() => {
          setConnectDialogOpen(false);
          setEditingConnected(null);
        }}
        onSave={(connected, options) => {
          const check: ConnectLicensingCheck | undefined = options.licensingCheck;
          const initialEntry = (() => {
            if (connected.forgeVisibility === "private") {
              return buildLicenseReportEntry(connected);
            }
            if (check?.evidence) {
              return buildLicenseReportEntry(connected, {
                evidence: check.evidence,
              });
            }
            if (check?.error) {
              return buildLicenseReportEntry(connected, {
                status:
                  check.status === 429
                    ? "rate-limited"
                    : check.status === 401
                      ? "auth-required"
                      : "failed",
                error: check.error,
                retryAt: check.retryAt,
              });
            }
            return buildLicenseReportEntry(connected);
          })();

          if (!editingConnected && options.boardPlacement === "new-board") {
            const res = createBoardFromConnectedProject(state, connected, {
              addToLibrary: options.addToLibrary,
              folderId: options.folderId,
              initialLicenseEntry: initialEntry,
            });
            if (res.limitExceeded) {
              setNotice(
                res.message ??
                  "Workspace limit reached. Export or delete an older project before creating another board.",
              );
              return;
            }
            setState(res.state);
            setView("workspace");
            setNotice(
              `Connected “${connected.name}” and created Source Board “${res.creativeProject.title}”.`,
            );
            if (initialEntry.status === "checking") {
              void runBackgroundLicenseCheck(connected, res.creativeProject.id);
            }
          } else {
            const existingConnected = state.connectedProjects ?? [];
            const isUpdatingConnected = existingConnected.some(
              (item) => item.id === connected.id,
            );
            if (
              !isUpdatingConnected &&
              existingConnected.length >= MAX_CONNECTED_PROJECTS
            ) {
              setNotice(
                `This workspace already has ${MAX_CONNECTED_PROJECTS} connected projects (the maximum). Remove one before connecting another.`,
              );
              return;
            }
            const upserted = upsertConnectedProject(state, connected, {
              addToBoard: options.boardPlacement === "active-board",
              addToLibrary: options.addToLibrary,
              folderId: options.folderId,
            });
            const candidateState =
              options.boardPlacement === "active-board"
                ? upsertBoardLicensingEntry(
                    upserted,
                    initialEntry,
                    upserted.board?.linkedProjectId,
                  )
                : upserted;
            const limit = checkWorkspaceLimits(candidateState);
            if (!limit.ok) {
              setNotice(limit.message);
              return;
            }
            setState(candidateState);
            if (
              options.boardPlacement === "active-board" &&
              initialEntry.status === "checking"
            ) {
              void runBackgroundLicenseCheck(
                connected,
                state.board?.linkedProjectId,
              );
            }
            setNotice(
              editingConnected
                ? `Updated connected project “${connected.name}”.`
                : `Connected “${connected.name}” (${connected.forgeVisibility} repo · ${connected.opensortsSharing === "shared" ? "shared card" : "private to you"}).`,
            );
          }
        }}
        onDeleteConnected={(connected) => {
          setState((s) => removeConnectedProject(s, connected.id));
          setNotice(`Removed connected project “${connected.name}”.`);
        }}
      />

      {/* Explicit Save / Discard / Cancel prompt when switching away from an unlinked draft */}
      {pendingSwitchTargetId && (
        <div className="inline-modal-backdrop" role="presentation">
          <div
            className="inline-modal-card"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="switch-draft-title"
          >
            <h3 id="switch-draft-title">Keep your unsaved board edits?</h3>
            <p>
              Your current working board has unsaved changes. Give it a name to
              save to Creative Projects before switching, or discard those edits.
            </p>
            <label className="switch-draft-label">
              <span className="sr-only">Board name</span>
              <input
                type="text"
                value={switchDraftTitle}
                maxLength={120}
                placeholder="Give your new board a name..."
                onChange={(e) => {
                  setSwitchDraftTitle(e.target.value);
                  if (switchDraftError && e.target.value.trim()) {
                    setSwitchDraftError("");
                  }
                }}
              />
            </label>
            {switchDraftError && (
              <p className="board-name-error" role="alert">
                {switchDraftError}
              </p>
            )}
            <div className="detail-actions">
              <button
                type="button"
                className="primary-button compact-btn"
                onClick={() => {
                  const trimmed = switchDraftTitle.trim();
                  if (!trimmed) {
                    setSwitchDraftError(
                      "Please give your board a name before saving.",
                    );
                    return;
                  }
                  const targetId = pendingSwitchTargetId;
                  const saved = saveCreativeProject(state, {
                    title: trimmed,
                    asNew: true,
                  });
                  if (saved.limitExceeded) {
                    setSwitchDraftError(
                      saved.message ??
                        "Workspace limit reached. Export or delete an older project before saving another.",
                    );
                    return;
                  }
                  const switched = switchCreativeProjectBoard(
                    saved.state,
                    targetId,
                  );
                  setState(switched.state);
                  setPendingSwitchTargetId(null);
                  setView("workspace");
                  setNotice(
                    `Saved “${saved.project.title}” and switched boards.`,
                  );
                }}
              >
                Save &amp; switch
              </button>
              <button
                type="button"
                className="outline-button compact-btn danger-text"
                onClick={() => {
                  const targetId = pendingSwitchTargetId;
                  setState((s) => reopenCreativeProject(s, targetId));
                  setPendingSwitchTargetId(null);
                  setView("workspace");
                  setNotice("Discarded unsaved draft and switched boards.");
                }}
              >
                Discard &amp; switch
              </button>
              <button
                type="button"
                className="ghost-button compact-btn"
                onClick={() => setPendingSwitchTargetId(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Portable Agent Handoff Preview & Consent Dialog */}
      <ExportHandoffDialog
        open={Boolean(exportDialogTarget)}
        title={
          exportDialogTarget?.kind === "project"
            ? `Export Source Board — ${exportDialogTarget.project.title}`
            : "Export Source Board"
        }
        briefMarkdown={
          exportDialogTarget?.kind === "project"
            ? buildCreativeProjectBrief(
                exportDialogTarget.project,
                projects,
                state.savedNotes,
                state.creativeProjects,
              )
            : exportDialogTarget?.kind === "active"
              ? buildWorkspaceBrief(state, projects)
              : ""
        }
        resumeMarkdown={
          exportDialogTarget?.kind === "project"
            ? buildCreativeProjectResumeBrief(
                exportDialogTarget.project,
                projects,
                state.savedNotes,
                state.creativeProjects,
              )
            : exportDialogTarget?.kind === "active"
              ? buildWorkspaceResumeBrief(state, projects)
              : ""
        }
        packingZip={packingWorkspace}
        showJsonOption={Boolean(exportDialogTarget)}
        jsonLabel={exportDialogTarget?.kind === "project" ? "Project draft JSON" : "Backup JSON"}
        tipDismissed={dismissedTips.has("export-open")}
        onDismissTip={handleDismissTip}
        onClose={() => setExportDialogTarget(null)}
        onDownloadMarkdown={() => {
          if (exportDialogTarget?.kind === "project") {
            exportCreativeProjectBrief(exportDialogTarget.project);
          } else {
            exportBrief();
          }
        }}
        onDownloadZip={() => {
          if (exportDialogTarget?.kind === "project") {
            void exportCreativeProjectZip(exportDialogTarget.project);
          } else {
            void exportStarterZip();
          }
        }}
        onDownloadJson={
          exportDialogTarget?.kind === "project"
            ? () => exportCreativeProjectJson(exportDialogTarget.project)
            : exportNotes
        }
      />

      {/* Sync Across Devices (always mounted for automatic signed-in sync; opened from bottom-left menu / Options) */}
      {ready && (
        <BoardSync
          board={state}
          onRestore={setState}
          open={syncDialogOpen}
          onClose={() => setSyncDialogOpen(false)}
          onSyncMeta={setSyncMeta}
          syncTipDismissed={dismissedTips.has("sync-open")}
          onDismissTip={handleDismissTip}
        />
      )}

      {/* Licensing Details Dialog (available anytime from Source Board, Creative Projects & Options; houses demoted manual shortlist) */}
      {(() => {
        const targetCp =
          licensingDialogTarget?.kind === "project"
            ? (state.creativeProjects ?? []).find(
                (cp) => cp.id === licensingDialogTarget.projectId,
              )
            : undefined;
        const targetSelectedIds = targetCp ? targetCp.selected : state.selected;
        const targetSelectedProjects = projects.filter((p) =>
          targetSelectedIds.includes(p.id),
        );
        const targetReport = targetCp
          ? targetCp.licensingReport
          : state.board?.licensingReport;
        const targetBoardId = targetCp
          ? targetCp.id
          : (state.board?.linkedProjectId ?? null);

        return (
          <LicensingDetailsDialog
            open={Boolean(licensingDialogTarget)}
            boardTitle={targetCp ? targetCp.title : state.board?.title}
            selectedProjects={targetSelectedProjects}
            report={targetReport}
            introTipDismissed={dismissedTips.has("licensing-details")}
            onDismissTip={handleDismissTip}
            onClose={() => setLicensingDialogTarget(null)}
            onRetryProject={(proj) => {
              void runBackgroundLicenseCheck(proj, targetBoardId, {
                force: true,
              });
            }}
            advancedShortlistSlot={
              <ShortlistBriefPanel
                onAddVerified={addVerifiedShortlistProjects}
              />
            }
          />
        );
      })()}

      {/* Link GitHub Repo & Explicit Public Card Publishing Dialog */}
      {(() => {
        const targetCp = publishDialog
          ? (state.creativeProjects ?? []).find(
              (cp) => cp.id === publishDialog.projectId,
            ) ?? null
          : null;
        const targetConn = targetCp?.connectedProjectId
          ? (state.connectedProjects ?? []).find(
              (c) => c.id === targetCp.connectedProjectId,
            ) ?? null
          : null;
        return (
          <PublishProjectDialog
            open={Boolean(publishDialog && targetCp)}
            mode={publishDialog?.mode ?? "link-repo"}
            project={targetCp}
            connectedProject={targetConn}
            profile={profileSettings}
            onClose={() => setPublishDialog(null)}
            onLinkedRepo={(projectId, repo) => {
              setState((s) => linkOutcomeRepoToCreativeProject(s, projectId, repo));
              setNotice(`Linked GitHub repo ${repo.repo} to your Creative Project.`);
            }}
            onPublishedChange={(projectId, published) => {
              setState((s) =>
                setCreativeProjectPublishedState(s, projectId, published),
              );
              setNotice(
                published
                  ? "Published your public OpenSorts project card."
                  : "Unpublished your OpenSorts project card.",
              );
            }}
          />
        );
      })()}

      {/* Project Detail & Progressive-Disclosure Source Inspector */}
      <dialog
        ref={detailDialog}
        className="project-dialog"
        onCancel={() => setDetail(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDetail(null);
        }}
        aria-labelledby="detail-title"
      >
        {detail && (
          <>
            <div className="detail-cover">
              {(detail as Partial<ConnectedProject>).headerLocalBlobId &&
              !detail.thumbnail ? (
                <LocalImage
                  blobId={(detail as ConnectedProject).headerLocalBlobId!}
                  alt={detail.name}
                  className="project-visual-img"
                />
              ) : (
                <ProjectVisual project={detail} priority mode="detail" />
              )}
              <button
                type="button"
                className="dialog-close"
                aria-label="Close project details"
                onClick={() => setDetail(null)}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <div className="detail-body">
              <div className="eyebrow">
                {categoryLabel(detail.category)} · {detail.name}
              </div>
              <h2 id="detail-title">{detail.title}</h2>
              <p className="detail-description">{detail.description}</p>

              <div className="detail-source-bar">
                <a
                  className="detail-visit-source"
                  data-testid="visit-project-source"
                  href={detail.source}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Visit project source</span>
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
                {detail.homepage && detail.homepage !== detail.source && (
                  <a
                    className="outline-button detail-homepage-link"
                    href={detail.homepage}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>Official site</span>
                    <ExternalLink size={15} aria-hidden="true" />
                  </a>
                )}
                <span className="detail-source-url" title={detail.source}>
                  {shortSourceDisplay(detail.source)}
                </span>
              </div>

              {(detail as Partial<ConnectedProject>).connected && (
                <div className="connected-detail-banner">
                  <div className="editorial-stamps">
                    <span className="stamp-pill">
                      Forge:{" "}
                      {(detail as ConnectedProject).forgeVisibility === "private"
                        ? "Private repository"
                        : "Public repository"}
                    </span>
                    <span className="stamp-pill">
                      OpenSorts:{" "}
                      {(detail as ConnectedProject).opensortsSharing === "shared"
                        ? "Explicitly shared card"
                        : "Private to you"}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="outline-button compact-btn"
                    onClick={() => {
                      const target = detail as ConnectedProject;
                      setDetail(null);
                      setEditingConnected(target);
                      setConnectDialogOpen(true);
                    }}
                  >
                    <Pencil size={14} aria-hidden="true" />
                    Edit description, images &amp; sharing
                  </button>
                  {((detail as ConnectedProject).additionalImages?.length ?? 0) >
                    0 && (
                    <div className="additional-images-grid">
                      {(detail as ConnectedProject).additionalImages!.map(
                        (img) => (
                          <figure key={img.id} className="additional-image-item">
                            {img.localBlobId ? (
                              <LocalImage
                                blobId={img.localBlobId}
                                alt={img.caption || `${detail.name} image`}
                              />
                            ) : img.url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={img.url}
                                alt={img.caption || `${detail.name} image`}
                              />
                            ) : null}
                            {img.caption && <figcaption>{img.caption}</figcaption>}
                          </figure>
                        ),
                      )}
                    </div>
                  )}
                </div>
              )}

              {(detail.categoryIds?.length ?? 0) > 0 && (
                <div className="cross-listings">
                  {(detail.categoryIds ?? []).map((id) => {
                    const c = taxonomy.find((item) => item.id === id);
                    return c ? (
                      <button
                        type="button"
                        key={id}
                        onClick={() => {
                          setDetail(null);
                          chooseCategory(c.name);
                          setView("explore");
                        }}
                      >
                        {categoryLabel(c.name)}
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </button>
                    ) : null;
                  })}
                </div>
              )}

              {detail.origin && (
                <p className="metadata-note">
                  Maintainer description from{" "}
                  {detail.origin === "gitlab" ? "GitLab" : "GitHub"}. Browsing
                  topic inferred from repository metadata.
                </p>
              )}

              {detail.possibilities.length > 0 && (
                <>
                  <h3>Useful starting point for…</h3>
                  <ul>
                    {detail.possibilities.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </>
              )}

              <div className="detail-warning">
                <Lightbulb size={19} aria-hidden="true" />
                <div>
                  <strong>
                    {setup
                      ? "External setup required"
                      : "Reference entry · evidence only"}
                  </strong>
                  <p>
                    {detail.requirements} OpenSorts saves source references and
                    optional pinned GitHub files locally; it does not run
                    arbitrary catalog software or establish legal reuse rights.
                  </p>
                </div>
              </div>

              {setup && (
                <div className="detail-warning">
                  <div>
                    <strong>How to get started outside OpenSorts</strong>
                    <p>{setup.setup}</p>
                    <a
                      href={setup.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {setup.label}
                    </a>
                  </div>
                </div>
              )}

              <details
                className="source-inspector"
                open={Boolean(detail.evidence)}
              >
                <summary className="source-inspector-summary">
                  <span>Source provenance &amp; license evidence</span>
                  <small>
                    {detail.evidence
                      ? `Pinned ${detail.evidence.revision.slice(0, 10)}`
                      : (detail.license ?? "Metadata uninspected")}
                  </small>
                </summary>
                <div className="source-info">
                  <span>Original repository</span>
                  <a
                    href={detail.source}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open {detail.repo} at source
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                  {detail.thumbnail && (
                    <a
                      href={detail.thumbnail.creditUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Media credit:{" "}
                      {detail.thumbnail.creditLabel ??
                        `Project media · ${detail.repo}`}
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  )}
                  {detail.editorialSources?.length ? (
                    <div className="editorial-provenance">
                      <span>Editorial provenance (directory metadata only)</span>
                      <div className="additional-license-links">
                        {detail.editorialSources.map((src) => (
                          <a
                            key={src.id}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={src.scopeNote}
                          >
                            {src.label}
                            <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                      <small>
                        Curated list licenses apply to directory metadata
                        only—not to this repository’s source code license or
                        media rights.
                      </small>
                    </div>
                  ) : null}
                  <small>
                    Activity signal:{" "}
                    <strong>{assessProjectHealth(detail).label}</strong>
                    {detail.replaces?.length
                      ? ` · Alternative to: ${detail.replaces.join(", ")}`
                      : ""}
                    {detail.newcomerFriendly
                      ? " · Newcomer-friendly (good-first-issue signal)"
                      : ""}
                    . Source evidence is for human review only. Review full
                    license texts, dependencies, and any separate model or media
                    rights before reuse.
                  </small>

                  {(detail.requestedRepo &&
                    detail.requestedRepo.toLowerCase() !==
                      detail.repo.toLowerCase()) ||
                  detail.archived ||
                  detail.fork ? (
                    <div className="editorial-stamps">
                      {detail.requestedRepo &&
                        detail.requestedRepo.toLowerCase() !==
                          detail.repo.toLowerCase() && (
                          <span className="stamp-pill">
                            Moved from {detail.requestedRepo}
                          </span>
                        )}
                      {detail.archived && (
                        <span className="stamp-pill stamp-pill-warn">
                          Archived repository
                        </span>
                      )}
                      {detail.fork && (
                        <span className="stamp-pill stamp-pill-warn">
                          Fork repository
                        </span>
                      )}
                    </div>
                  ) : null}

                  <div className="source-facts">
                    <span>
                      License summary
                      <strong>
                        {detail.evidence?.licenseStatus === "dual-or-multi-file"
                          ? "Multiple / dual license files — review all"
                          : detail.evidence?.licenseStatus ===
                              "custom-or-unrecognized"
                            ? "Custom / unrecognized — inspect file"
                            : licenseSummary(
                                detail.evidence?.license ?? detail.license,
                              )}
                      </strong>
                    </span>
                    <span>
                      Reported license
                      <strong>
                        {detail.evidence?.license ??
                          detail.license ??
                          "Not identified"}
                      </strong>
                    </span>
                    <span>
                      Source host
                      <strong>{sourceHostLabel(detail)}</strong>
                    </span>
                    {detail.updatedAt && (
                      <span>
                        Last activity
                        <strong>{detail.updatedAt.slice(0, 10)}</strong>
                      </span>
                    )}
                    {detail.platformHints?.length ? (
                      <span>
                        Platform clues · inferred
                        <strong>{detail.platformHints.join(", ")}</strong>
                      </span>
                    ) : null}
                  </div>

                  {detail.thumbnail && (
                    <a
                      className="thumbnail-credit"
                      href={detail.thumbnail.creditUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Preview credit &amp; original documentation{" "}
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  )}

                  {isGitHubRepoProject(detail) && (
                    <button
                      type="button"
                      className="outline-button"
                      onClick={inspectSource}
                      disabled={inspecting}
                    >
                      {inspecting
                        ? "Recording pinned snapshot…"
                        : detail.evidence
                          ? "Refresh pinned evidence"
                          : "Record pinned commit & license evidence"}
                      <ExternalLink size={14} aria-hidden="true" />
                    </button>
                  )}

                  {inspectionError && (
                    <p className="inspection-error" role="status">
                      {inspectionError}
                    </p>
                  )}

                  {!isGitHubRepoProject(detail) && (
                    <small>
                      Automated commit pinning is currently connected for GitHub
                      repositories only. Use Visit project source above to
                      review upstream files and license terms directly.
                    </small>
                  )}

                  {detail.evidence && (
                    <div className="source-evidence">
                      <strong>Pinned source snapshot (evidence only)</strong>
                      <a
                        href={`${detail.source}/tree/${detail.evidence.revision}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Revision {detail.evidence.revision.slice(0, 12)}{" "}
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                      <small>
                        Checked {detail.evidence.checkedAt.slice(0, 10)}.
                        Records files at one commit; does not establish reuse
                        permission.
                      </small>
                      {detail.evidence.licensePath ? (
                        <a
                          href={`${detail.source}/blob/${detail.evidence.revision}/${detail.evidence.licensePath.split("/").map(encodeURIComponent).join("/")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Read pinned {detail.evidence.licensePath}{" "}
                          <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      ) : (
                        <small>
                          No root license file identified at this revision.
                          Review the repository manually.
                        </small>
                      )}
                      {detail.evidence.additionalLicensePaths?.length ? (
                        <div className="additional-license-links">
                          {detail.evidence.additionalLicensePaths.map(
                            (extra) => (
                              <a
                                key={extra}
                                href={`${detail.source}/blob/${detail.evidence!.revision}/${extra.split("/").map(encodeURIComponent).join("/")}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Additional file: {extra}{" "}
                                <ExternalLink size={12} aria-hidden="true" />
                              </a>
                            ),
                          )}
                        </div>
                      ) : null}
                      {detail.evidence.licenseExcerpt && (
                        <pre className="source-excerpt">
                          {detail.evidence.licenseExcerpt}
                        </pre>
                      )}
                      {detail.evidence.readmePath && (
                        <details>
                          <summary>Read pinned README excerpt</summary>
                          <pre>
                            {detail.evidence.readmeExcerpt ??
                              "Documentation text was unavailable."}
                          </pre>
                          <a
                            href={`${detail.source}/blob/${detail.evidence.revision}/${detail.evidence.readmePath.split("/").map(encodeURIComponent).join("/")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Open project README{" "}
                            <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        </details>
                      )}
                    </div>
                  )}
                </div>
              </details>

              {(() => {
                const publishedCard =
                  communityCards.find((c) => c.id === detail.id) ??
                  ((detail as Partial<ConnectedProject>).sharedCardId
                    ? communityCards.find(
                        (c) =>
                          c.id ===
                          (detail as Partial<ConnectedProject>).sharedCardId,
                      )
                    : undefined);
                const publishedId =
                  publishedCard?.id ??
                  ((detail as Partial<ConnectedProject>).opensortsSharing ===
                  "shared"
                    ? (detail as Partial<ConnectedProject>).sharedCardId
                    : undefined);
                return (
                  <ProjectReviewsSection
                    project={detail}
                    publishedCardId={publishedId}
                    initialUpvoteCount={publishedCard?.upvoteCount ?? 0}
                    initialViewerUpvoted={publishedCard?.viewerUpvoted ?? false}
                    onVoteChange={(cardId, upvoted, upvoteCount) =>
                      setCommunityCards((prev) =>
                        prev.map((c) =>
                          c.id === cardId
                            ? { ...c, viewerUpvoted: upvoted, upvoteCount }
                            : c,
                        ),
                      )
                    }
                  />
                );
              })()}

              <div className="detail-actions">
                {isCanonicalAudioSynthProject(detail) && (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => {
                      const project = detail;
                      setDetail(null);
                      openAudioSynthStudio(project);
                    }}
                  >
                    Open AudioSynth studio
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  className={
                    isCanonicalAudioSynthProject(detail)
                      ? "outline-button"
                      : "primary-button"
                  }
                  onClick={() => {
                    if (!state.selected.includes(detail.id)) {
                      toggle(detail.id, "selected");
                    }
                    setDetail(null);
                    openWorkspace();
                  }}
                >
                  {state.selected.includes(detail.id)
                    ? "View on Source board"
                    : `Add ${detail.name} to board`}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="outline-button"
                  data-testid="start-board-from-discovery"
                  onClick={() => handleStartBoardFromDiscovery(detail)}
                >
                  <Plus size={16} aria-hidden="true" />
                  Start new board
                </button>
                <button
                  type="button"
                  className="outline-button"
                  onClick={() => toggle(detail.id, "saved")}
                >
                  <Bookmark size={16} aria-hidden="true" />
                  {state.saved.includes(detail.id)
                    ? "Saved in library"
                    : "Save to library"}
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  aria-pressed={upvotedIds.includes(detail.id)}
                  title="Saved only in this browser — not a global vote"
                  onClick={() => handleLocalUpvote(detail)}
                >
                  <ThumbsUp
                    size={16}
                    fill={upvotedIds.includes(detail.id) ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                  {upvotedIds.includes(detail.id)
                    ? "Upvoted (local only)"
                    : "Upvote locally"}
                </button>
                <ShareRepoPopover
                  name={detail.name}
                  repo={detail.repo}
                  source={detail.source}
                  description={detail.description}
                  coverUrl={detail.thumbnail?.url}
                  align="left"
                  onStatus={(msg) => setNotice(msg)}
                />
              </div>
            </div>
          </>
        )}
      </dialog>

      {/* Secondary Dialog: All Topics / Clear Notes / How It Works */}
      <dialog
        ref={infoDialog}
        className="info-dialog"
        onCancel={() => setInfo(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setInfo(null);
        }}
        aria-labelledby="info-title"
      >
        <button
          type="button"
          className="dialog-close"
          aria-label="Close dialog"
          onClick={() => setInfo(null)}
        >
          <X size={20} aria-hidden="true" />
        </button>

        {info === "categories" ? (
          <>
            <span className="eyebrow">
              Browse by topic
            </span>
            <h2 id="info-title">Choose a creative area.</h2>
            <p>
              Projects can appear in more than one topic. Pick a direction to
              filter Explore.
            </p>
            <div className="outcome-grid">
              {taxonomy.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => {
                    chooseCategory(c.name);
                    setView("explore");
                  }}
                >
                  <strong>
                    {categoryLabel(c.name)}
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </strong>
                  <span>{c.description}</span>
                  <small>
                    {c.subcategories
                      .map((s) => s.name)
                      .slice(0, 3)
                      .join(" · ")}
                  </small>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                chooseCategory("Everything");
                setView("explore");
              }}
            >
              Show everything <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </>
        ) : info === "reset" ? (
          <>
            <h2 id="info-title">Clear board notes?</h2>
            <p>
              Your selected and saved projects will stay. Export a JSON or
              Markdown backup first if you want to keep your notes.
            </p>
            <div className="detail-actions">
              <button
                type="button"
                className="outline-button"
                onClick={exportNotes}
              >
                <Download size={16} aria-hidden="true" />
                Export JSON
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={() => {
                  setState((s) => ({ ...s, messages: [] }));
                  setInfo(null);
                }}
              >
                Clear notes
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="eyebrow">
              How OpenSorts works
            </span>
            <h2 id="info-title">
              Organize open sources,
              <br />
              keep pinned evidence.
            </h2>
            <p>
              OpenSorts is a browser-local source board for individual creators.
              Collect public GitHub and GitLab repositories, write your own
              notes, record optional commit-pinned GitHub license files, and
              export portable Markdown, JSON, or ZIP records.
            </p>
            <ol className="how-list">
              <li>
                <strong>Collect sources.</strong> Bookmark projects in Saved
                library or select them onto your Source board.
              </li>
              <li>
                <strong>Record optional evidence.</strong> Inspect a GitHub
                repository or check a short URL list to pin commits, canonical
                moves, archived/fork flags, and license excerpts.
              </li>
              <li>
                <strong>Export cleanly.</strong> Download Markdown, JSON, or ZIP
                bundles containing only your explicitly selected projects and
                notes.
              </li>
            </ol>
            <div className="detail-warning">
              <Lightbulb size={18} aria-hidden="true" />
              <p>
                Everything stays in this browser. Pinned files and excerpts are
                recorded as source evidence for human review only—they do not
                establish legal reuse rights or execute repository code. No AI
                model, cloud account, or billing is connected.
              </p>
            </div>
            <div className="detail-actions">
              <button
                type="button"
                className="outline-button"
                onClick={replayQuickGuide}
              >
                <BookOpen size={16} aria-hidden="true" />
                Replay quick guide
              </button>
            </div>
          </>
        )}
      </dialog>

      {/* Right-click / keyboard context menu for "On your board" items */}
      {boardContextMenu && (
        <div
          className="board-context-menu"
          role="menu"
          aria-label={`Actions for ${boardContextMenu.project.name}`}
          style={{ left: boardContextMenu.x, top: boardContextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            role="menuitem"
            className="board-context-delete"
            onClick={() => {
              const target = boardContextMenu.project;
              setBoardContextMenu(null);
              setPendingBoardDelete(target);
            }}
          >
            <Trash2 size={15} aria-hidden="true" />
            Delete
          </button>
        </div>
      )}

      {/* Confirmation dialog for deleting a project from "On your board" */}
      <dialog
        ref={deleteDialog}
        className="info-dialog confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="board-delete-title"
        aria-describedby="board-delete-desc"
        onCancel={(e) => {
          e.preventDefault();
          setPendingBoardDelete(null);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setPendingBoardDelete(null);
        }}
      >
        <h2 id="board-delete-title">
          Are you sure you want to delete this project from your board?
        </h2>
        <p id="board-delete-desc">
          {pendingBoardDelete
            ? `${pendingBoardDelete.name} will be removed from On your board. If it is saved in your Saved library, it will stay saved there.`
            : "If this project is saved in your Saved library, it will stay saved there."}
        </p>
        <div className="detail-actions">
          <button
            type="button"
            className="primary-button danger-button"
            onClick={confirmDeleteFromBoard}
          >
            Yes
          </button>
          <button
            type="button"
            className="outline-button"
            onClick={() => setPendingBoardDelete(null)}
          >
            Cancel
          </button>
        </div>
      </dialog>
    </div>

    {/* Opaque veil during splash-to-guide so the main GUI stays 100% concealed throughout crossfade */}
    {introPhase === "splash-to-guide" && (
      <div
        className="onboarding-veil"
        aria-hidden="true"
        data-testid="onboarding-veil"
      />
    )}

      <CommunityLeadsDialog
        open={communityLeadsOpen}
        onClose={() => setCommunityLeadsOpen(false)}
        onAddLeadToBoard={(leadProject) => {
          setState((s) => {
            const reg = registerProjects(s, [leadProject]);
            return reg.selected.includes(leadProject.id)
              ? reg
              : { ...reg, selected: [...reg.selected, leadProject.id].slice(0, 100) };
          });
          setNotice(`Added user-supplied lead “${leadProject.repo}” to your board.`);
        }}
        onInspectLead={(leadProject) => {
          setState((s) => registerProjects(s, [leadProject]));
          setDetail(leadProject);
          setInspectionError("");
        }}
      />

    <SettingsDialog
      open={settingsOpen}
      initialTab={settingsInitialTab}
      signedIn={syncMeta.signedIn}
      profile={profileSettings}
      a11yPrefs={a11yPrefs}
      onChangeProfile={(next) => setProfileSettings(next)}
      onChangeA11yPrefs={(next) => {
        setA11yPrefs(next);
        applyAccessibilityPrefsToDocument(next);
      }}
      onOpenSync={() => setSyncDialogOpen(true)}
      onResetTips={handleResetTips}
      onReplayGuide={replayQuickGuide}
      onClose={() => setSettingsOpen(false)}
    />

    <PublicProfileDialog
      projectId={publicProfileTarget?.projectId ?? null}
      fallbackName={publicProfileTarget?.displayName}
      onClose={() => setPublicProfileTarget(null)}
    />

    <TutorialTipModal
      stepId={introPhase === "done" ? tutorialQueue.active : null}
      onDismiss={handleDismissTutorialTip}
    />

    {/* Single Persistent Onboarding Window */}
    <GuidedWalkthrough
      open={
        introPhase === "guide" ||
        (introPhase === "splash-to-guide" && splashFadingToGuide)
      }
      crossfading={introPhase === "splash-to-guide" && splashFadingToGuide}
      runId={guideRunId}
      onComplete={finishOnboarding}
      onSkip={finishOnboarding}
    />

    {/* Approved Startup Splash (Compass-Folio + OpenSorts Wordmark Sorting) */}
    {(introPhase === "splash-to-guide" || introPhase === "splash-to-app") && (
      <StartupSplash
        onFadeStart={
          introPhase === "splash-to-guide"
            ? () => setSplashFadingToGuide(true)
            : undefined
        }
        onComplete={finishSplash}
        replay={splashReplay}
      />
    )}
    </>
  );
}

function CapabilityResults({ query }: { query: string }) {
  const matches = discoveryCandidates(query);
  if (!matches.length) return null;
  return (
    <section className="starting-point" aria-label="Candidate sources">
      <div>
        <span className="starting-point-kicker">Reference candidates</span>
        <strong>Candidate sources</strong>
        <p>
          Check whether these projects fit your goal. Compatibility and setup
          still need manual review.
        </p>
        <ul>
          {matches.map((item) => (
            <li key={item.url}>
              <a href={item.url} target="_blank" rel="noopener noreferrer">
                {item.name}
              </a>
              <p>
                {item.role} · {item.function}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
