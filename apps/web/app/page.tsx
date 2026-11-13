"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  Search,
  Plus,
  X,
  Check,
  Compass,
  Layers3,
  Sparkles,
  ArrowLeft,
  ExternalLink,
  Bookmark,
  SlidersHorizontal,
  ChevronDown,
  Download,
  Trash2,
  CircleHelp,
  Lightbulb,
} from "lucide-react";
import { catalog, categories, findProjects, type Project } from "@/lib/catalog";
import {
  initialState,
  readState,
  addMessage,
  storageKey,
  legacyStorageKey,
  type WorkspaceState,
  allProjects,
  registerProjects,
} from "@/lib/workspace";
import { ProjectArt } from "@/components/project-art";
import { useDiscovery } from "@/hooks/use-discovery";
import { ProjectVisual } from "@/components/project-visual";
import {
  taxonomy,
  categoryByName,
  matchesFacets,
  matchesSubcategory,
  licenseSummary,
  type FacetFilters,
} from "@/lib/taxonomy";
type View = "explore" | "saved" | "workspace";

export default function Home() {
  const [state, setState] = useState<WorkspaceState>(initialState),
    [ready, setReady] = useState(false),
    [warning, setWarning] = useState("");
  const [view, setView] = useState<View>("explore"),
    [query, setQuery] = useState(""),
    [submittedQuery, setSubmittedQuery] = useState(""),
    [discoveryMode, setDiscoveryMode] = useState<"live" | "collection">("live"),
    [category, setCategory] = useState("Everything"),
    [sort, setSort] = useState("featured"),
    [prompt, setPrompt] = useState("");
  const [detail, setDetail] = useState<Project | null>(null),
    [info, setInfo] = useState<
      "plans" | "about" | "reset" | "categories" | null
    >(null),
    [notice, setNotice] = useState("");
  const detailDialog = useRef<HTMLDialogElement>(null),
    infoDialog = useRef<HTMLDialogElement>(null),
    end = useRef<HTMLDivElement>(null),
    composer = useRef<HTMLTextAreaElement>(null);
  const [inspecting, setInspecting] = useState(false),
    [inspectionError, setInspectionError] = useState("");
  const [source, setSource] = useState("github"),
    [license, setLicense] = useState("any"),
    [previewsLoading, setPreviewsLoading] = useState(false);
  const attemptedPreviews = useRef(new Set<string>());
  const previewBusy = useRef(false);
  const [subcategory, setSubcategory] = useState("");
  const [intent, setIntent] = useState("remix");
  const [facets, setFacets] = useState<FacetFilters>({
    platform: "any",
    effort: "any",
    skill: "any",
    recent: false,
    replaces: "",
    tinkerers: false,
  });
  const chosenCategory = categoryByName(category);
  const visibleCategories = [
    "Everything",
    ...taxonomy.slice(0, 4).map((c) => c.name),
    ...(category !== "Everything" &&
    !taxonomy.slice(0, 4).some((c) => c.name === category)
      ? [category]
      : []),
  ];
  const projects = allProjects(state);
  const discovery = useDiscovery(
    submittedQuery,
    category,
    view === "explore" && discoveryMode === "live",
    source,
    license,
    sort === "name" ? "featured" : sort,
    subcategory,
  );
  discovery.accept.current = (items) =>
    setState((s) => registerProjects(s, items));
  const selected = projects.filter((p) => state.selected.includes(p.id));
  const results = (
    view === "saved"
      ? projects.filter((p) =>
          `${p.name} ${p.title} ${p.description}`
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
      : discoveryMode === "live"
        ? (discovery.data?.projects ?? []).map(
            (p) => projects.find((x) => x.id === p.id) ?? p,
          )
        : findProjects(query).map(
            (p) => projects.find((x) => x.id === p.id) ?? p,
          )
  )
    .filter(
      (p) =>
        ((view === "explore" && discoveryMode === "live") ||
          category === "Everything" ||
          p.categoryIds?.includes(chosenCategory?.id ?? "")) &&
        (view !== "saved" || state.saved.includes(p.id)) &&
        matchesFacets(p, facets) &&
        ((view === "explore" && discoveryMode === "live") ||
          matchesSubcategory(p, category, subcategory)),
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
  function chooseCategory(name: string) {
    setCategory(name);
    setSubcategory("");
    setInfo(null);
  }
  useEffect(() => {
    setInspectionError("");
  }, [detail?.id]);
  useEffect(() => {
    if (
      discovery.data &&
      view === "explore" &&
      discoveryMode === "live" &&
      source === "github"
    )
      void loadPreviews(true);
  }, [discovery.data?.checkedAt, discovery.data?.page]);
  useEffect(() => {
    try {
      const r = readState(localStorage.getItem(storageKey) ?? localStorage.getItem(legacyStorageKey));
      setState(r.state);
      if (r.recovered)
        setWarning(
          "Your previous workspace could not be fully restored. You can keep working and export a new copy.",
        );
    } catch {
      setWarning(
        "Browser storage is unavailable. Export your work before leaving.",
      );
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      setWarning(
        "Your workspace could not be saved in this browser. Export it before leaving.",
      );
    }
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
    if (view === "workspace") end.current?.scrollIntoView({ block: "nearest" });
  }, [state.messages, view]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3200);
    return () => clearTimeout(t);
  }, [notice]);
  function toggle(id: string, key: "selected" | "saved") {
    if (!state[key].includes(id) && state[key].length >= 100) {
      setNotice(
        "This workspace can keep 100 projects in each collection. Export your notes or remove a project to make room.",
      );
      return;
    }
    setState((s) => ({
      ...s,
      [key]: s[key].includes(id)
        ? s[key].filter((x) => x !== id)
        : [...s[key], id],
    }));
  }
  function submit(event?: FormEvent, text = prompt) {
    event?.preventDefault();
    if (!text.trim() || !ready) return;
    setState((s) => addMessage(s, text));
    setPrompt("");
    setView("workspace");
  }
  function openWorkspace() {
    setView("workspace");
    setTimeout(() => composer.current?.focus(), 0);
  }
  function searchIdea(text: string) {
    setQuery(text.slice(0, 200));
    setSubmittedQuery(text.slice(0, 200));
    setCategory("Everything");
    setSubcategory("");
    setDiscoveryMode("live");
    setView("explore");
  }
  async function loadPreviews(quiet = false) {
    if (previewBusy.current) return;
    const candidates = results
      .filter(
        (p) =>
          p.origin !== "gitlab" &&
          !p.thumbnail &&
          !attemptedPreviews.current.has(p.id),
      )
      .slice(0, 3);
    previewBusy.current = true;
    setPreviewsLoading(true);
    let found = 0;
    for (const project of candidates) {
      attemptedPreviews.current.add(project.id);
      try {
        const response = await fetch(
          `/api/thumbnail?repo=${encodeURIComponent(project.repo)}`,
        );
        const payload = (await response.json()) as {
          error?: string;
          thumbnail?: Project["thumbnail"];
        };
        if (!response.ok) {
          setNotice(
            payload.error || "Project previews are resting. Try again later.",
          );
          break;
        }
        if (payload.thumbnail) {
          found++;
          setState((s) =>
            registerProjects(s, [{ ...project, thumbnail: payload.thumbnail }]),
          );
        }
      } catch {
        setNotice("Preview images couldn’t be checked right now.");
        break;
      }
    }
    if (candidates.length && !quiet)
      setNotice(
        found
          ? `Found ${found} project documentation preview${found === 1 ? "" : "s"}.`
          : "No suitable preview was found in these project docs. Illustrations remain as fallbacks.",
      );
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
      const payload = (await response.json()) as Project & { error?: string };
      if (!response.ok)
        throw new Error(payload.error || "Source inspection is unavailable.");
      const enhanced = {
        ...chosen,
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
  function exportNotes() {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            ...state,
            exportedAt: new Date().toISOString(),
            sources: selected.map((p) => ({ name: p.name, url: p.source })),
            note: "Planning workspace only. No project source or generated application is included.",
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "open-sorts-workspace.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(
      "Workspace exported with your ideas, selections, and source links.",
    );
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <button
          className="brand"
          onClick={() => setView("explore")}
          aria-label="OpenSorts home"
        >
          <span className="brand-symbol">
            o<span>•</span>
          </span>
          <span>
            OpenSorts<span className="brand-period">.</span>
          </span>
        </button>
        <div className="sidebar-section">YOUR NEXT SOMETHING</div>
        <nav aria-label="Main navigation">
          <button
            className={`nav-item ${view === "explore" ? "active" : ""}`}
            onClick={() => setView("explore")}
          >
            <Compass size={19} />
            Explore
            <span className="nav-dot" />
          </button>
          <button
            className={`nav-item ${view === "saved" ? "active" : ""}`}
            onClick={() => setView("saved")}
          >
            <Bookmark size={19} />
            Saved projects<span className="count">{state.saved.length}</span>
          </button>
          <button
            className={`nav-item ${view === "workspace" ? "active" : ""}`}
            onClick={openWorkspace}
          >
            <Layers3 size={19} />
            My workspace
            {selected.length > 0 && (
              <span className="count">{selected.length}</span>
            )}
          </button>
        </nav>
        <div className="sidebar-projects">
          <div className="sidebar-section">ON YOUR WORKBENCH</div>
          {selected.length ? (
            selected.slice(0, 5).map((p) => (
              <button
                className="mini-project"
                key={p.id}
                onClick={() => setDetail(p)}
              >
                <span className={`project-dot ${p.art}`} />
                {p.name}
                <ArrowUpRight size={13} />
              </button>
            ))
          ) : (
            <p>
              Good ideas start somewhere.
              <br />
              Add a project that catches your eye.
            </p>
          )}
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <Sparkles size={21} />
            <strong>
              A little inspiration.
              <br />A lot of possibility.
            </strong>
            <p>
              Start with what exists.
              <br />
              Make something that doesn’t.
            </p>
            <button
              onClick={() => {
                setView("explore");
                setQuery("");
                setCategory("Everything");
                setSubcategory("");
              }}
            >
              Find your starting point <ArrowUpRight size={15} />
            </button>
          </div>
          <button className="help-link" onClick={() => setInfo("about")}>
            <CircleHelp size={17} />
            How OpenSorts works
          </button>
          <div className="profile">
            <span className="avatar">Y</span>
            <div>
              <strong>Your space</strong>
              <small>Local prototype</small>
            </div>
            <button aria-label="View plans" onClick={() => setInfo("plans")}>
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            Your ideas, with a head start <span>/</span>{" "}
            <strong>
              {view === "workspace"
                ? "Workspace"
                : view === "saved"
                  ? "Saved projects"
                  : "Explore"}
            </strong>
          </div>
          <div className="top-actions">
            <span className="prototype">
              <i />
              Early access
            </span>
            <button
              className="plain-button plans-button"
              onClick={() => setInfo("plans")}
            >
              Plans <ArrowUpRight size={14} />
            </button>
          </div>
        </header>
        <main id="main">
          {warning && (
            <div className="storage-warning" role="status">
              {warning}
              <button onClick={exportNotes}>Export workspace</button>
            </div>
          )}
          {view !== "workspace" ? (
            <>
              <section className="hero">
                <div className="hero-copy">
                  <div className="eyebrow">
                    <span />
                    OPEN POSSIBILITIES
                  </div>
                  <h1>
                    {view === "saved" ? (
                      <>
                        A few things
                        <br />
                        worth <em>keeping.</em>
                      </>
                    ) : (
                      <>
                        You don’t have to
                        <br />
                        start from <em>scratch.</em>
                      </>
                    )}
                  </h1>
                  <p>
                    {view === "saved"
                      ? "Your collection of starting points. Pick one, or put a few together."
                      : "An open world of software. A starting point for your idea.\nFind something you love. Make it something of your own."}
                  </p>
                </div>
                <div className="hero-flower" aria-hidden="true">
                  <svg viewBox="0 0 220 220">
                    <path
                      d="M110 20C140-14 160 39 150 57C195 32 218 76 184 98C233 111 202 158 170 148C183 194 133 214 115 177C94 220 50 193 61 158C16 179-6 130 36 114C-4 92 27 45 61 61C43 17 94-4 110 20Z"
                      fill="currentColor"
                    />
                    <path
                      d="M73 111c13 24 46 32 69 10M82 86l1 8m48-8 1 8"
                      fill="none"
                      stroke="#f9f6ef"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>
                    GOOD THINGS
                    <br />
                    START WITH A WHAT IF.
                  </span>
                </div>
              </section>
              <section className="idea-entry" aria-label="Start from an idea">
                <span className="idea-icon">
                  <Sparkles size={23} />
                </span>
                <div>
                  <strong>Already have a what if?</strong>
                  <span>
                    Tell us what you want to make. Start from an idea, not a
                    blank page.
                  </span>
                </div>
                <button onClick={openWorkspace}>
                  Start with an idea <ArrowUpRight size={17} />
                </button>
              </section>
              <section
                className="catalog-section"
                aria-label="Project discovery"
              >
                <div className="section-heading">
                  <div>
                    <h2>
                      {view === "saved"
                        ? "Your saved projects"
                        : "Find your next starting point"}
                    </h2>
                    <p>
                      {view === "saved"
                        ? "Saved in this browser. Ready whenever inspiration hits."
                        : "Useful, playful, unexpected. There’s more out there than you think."}
                    </p>
                  </div>
                  <span className="sample-label">
                    {view === "saved"
                      ? "Your collection"
                      : discoveryMode === "live"
                        ? "Live project discovery"
                        : "Starter collection · 9 projects"}
                  </span>
                </div>
                {view === "explore" && (
                  <div
                    className="discovery-modes"
                    role="group"
                    aria-label="Discovery source"
                  >
                    <button
                      aria-pressed={discoveryMode === "live"}
                      onClick={() => setDiscoveryMode("live")}
                    >
                      Explore live projects <ArrowUpRight size={13} />
                    </button>
                    <button
                      aria-pressed={discoveryMode === "collection"}
                      onClick={() => setDiscoveryMode("collection")}
                    >
                      Starter collection
                    </button>
                    <span>Source rights and readiness need review.</span>
                  </div>
                )}
                {view === "explore" && discoveryMode === "live" && (
                  <div className="discovery-filters">
                    <label>
                      Look in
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
                    <span>
                      {source === "gitlab"
                        ? "GitLab search does not report licenses. Review at source."
                        : "Licenses are reported by GitHub, not approved for your intended use."}
                    </span>
                  </div>
                )}
                <form
                  className="search-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (query === submittedQuery) discovery.retry();
                    else setSubmittedQuery(query);
                  }}
                >
                  <label className="search-box">
                    <Search size={18} />
                    <input
                      value={query}
                      maxLength={200}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="What would you like to make? Try music, photos, a smarter home…"
                      aria-label="Search projects"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery("");
                          setSubmittedQuery("");
                        }}
                        aria-label="Clear search"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </label>
                  {view === "explore" && discoveryMode === "live" && (
                    <button
                      className="primary-button search-submit"
                      type="submit"
                      disabled={discovery.loading}
                    >
                      Search <Search size={14} />
                    </button>
                  )}
                  <label className="sort-box">
                    <SlidersHorizontal size={16} />
                    <select
                      aria-label="Sort projects"
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                    >
                      <option value="featured">
                        {discoveryMode === "live" ? "Relevant" : "Featured"}
                      </option>
                      <option value="stars">Most starred</option>
                      <option value="updated">Recently active</option>
                      <option value="name">Name A–Z (loaded)</option>
                    </select>
                  </label>
                </form>
                <div
                  className="categories"
                  role="group"
                  aria-label="Project categories"
                >
                  {visibleCategories.map((c) => (
                    <button
                      aria-pressed={category === c}
                      className={`category ${category === c ? "selected" : ""}`}
                      onClick={() => chooseCategory(c)}
                      key={c}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <div className="category-browser">
                  <button
                    className="outline-button"
                    onClick={() => setInfo("categories")}
                  >
                    <Compass size={15} />
                    Browse all 17 categories
                  </button>
                  <label className="tinkerer-toggle">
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
                    For tinkerers{" "}
                    <span>Libraries, frameworks & developer tools</span>
                  </label>
                </div>
                {chosenCategory && (
                  <div className="subcategory-row">
                    <label>
                      Explore {chosenCategory.name}
                      <select
                        aria-label="Project subcategory"
                        value={subcategory}
                        onChange={(e) => setSubcategory(e.target.value)}
                      >
                        <option value="">All in this category</option>
                        {chosenCategory.subcategories.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p>{chosenCategory.description}</p>
                  </div>
                )}
                <details className="facet-panel">
                  <summary>
                    Refine your discovery <SlidersHorizontal size={14} />
                  </summary>
                  <div className="facet-grid">
                    <label>
                      How you’ll use it
                      <select
                        aria-label="How you will use the project"
                        value={intent}
                        onChange={(e) => setIntent(e.target.value)}
                      >
                        <option value="remix">Customize or remix it</option>
                        <option value="use">Just use it</option>
                        <option value="contribute">Contribute to it</option>
                      </select>
                    </label>
                    <label>
                      Platform clues
                      <select
                        aria-label="Platform filter"
                        value={facets.platform}
                        onChange={(e) =>
                          setFacets((f) => ({ ...f, platform: e.target.value }))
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
                      Effort to start
                      <select
                        aria-label="Starting effort filter"
                        value={facets.effort}
                        onChange={(e) =>
                          setFacets((f) => ({ ...f, effort: e.target.value }))
                        }
                      >
                        <option value="any">Any / not reviewed</option>
                        <option value="unknown">Not reviewed yet</option>
                        <option value="browser">
                          Works in a browser · reviewed
                        </option>
                        <option value="install">
                          One-click install · reviewed
                        </option>
                        <option value="setup">Needs setup · reviewed</option>
                        <option value="server">
                          Needs a server · reviewed
                        </option>
                      </select>
                    </label>
                    <label>
                      Skill level
                      <select
                        aria-label="Skill level filter"
                        value={facets.skill}
                        onChange={(e) =>
                          setFacets((f) => ({ ...f, skill: e.target.value }))
                        }
                      >
                        <option value="any">Any / not reviewed</option>
                        <option value="unknown">Not reviewed yet</option>
                        <option value="beginner">Beginner · reviewed</option>
                        <option value="hobbyist">Hobbyist · reviewed</option>
                        <option value="pro">Pro · reviewed</option>
                      </select>
                    </label>
                    <label>
                      What would you like to replace?
                      <input
                        aria-label="Replacement filter"
                        value={facets.replaces}
                        onChange={(e) =>
                          setFacets((f) => ({ ...f, replaces: e.target.value }))
                        }
                        placeholder="e.g. Photoshop or Notion"
                        maxLength={80}
                      />
                    </label>
                    <label className="facet-check">
                      <input
                        type="checkbox"
                        checked={facets.recent}
                        onChange={(e) =>
                          setFacets((f) => ({ ...f, recent: e.target.checked }))
                        }
                      />
                      Source activity in the past 90 days
                    </label>
                  </div>
                  <p>
                    These filters narrow loaded results. Platform clues and
                    replacement claims come from metadata. Setup, skill,
                    community health, and beginner-friendly documentation still
                    need review.
                  </p>
                  <button
                    className="text-button"
                    onClick={() =>
                      setFacets({
                        platform: "any",
                        effort: "any",
                        skill: "any",
                        recent: false,
                        replaces: "",
                        tinkerers: false,
                      })
                    }
                  >
                    Reset filters
                  </button>
                </details>
                <div className="catalog-caption">
                  <span>
                    {results.length} starting point
                    {results.length === 1 ? "" : "s"}
                    {(discoveryMode === "live" ? submittedQuery : query)
                      ? ` for “${discoveryMode === "live" ? submittedQuery : query}”`
                      : " to explore"}
                  </span>
                  <span>
                    {discoveryMode === "live" &&
                    view === "explore" &&
                    discovery.data
                      ? discovery.data.totalIsEstimate
                        ? "Public source results · illustrated fallbacks"
                        : `${discovery.data.total.toLocaleString()} public matches · illustrated fallbacks`
                      : "Original illustrations · linked to real projects"}
                  </span>
                </div>
                {view === "explore" && discoveryMode === "live" && (
                  <div
                    className="discovery-status"
                    role="status"
                    aria-live="polite"
                  >
                    {discovery.loading ? (
                      <span>Finding your next starting point…</span>
                    ) : discovery.error ? (
                      <div>
                        <strong>{discovery.error}</strong>
                        {discovery.error.startsWith("Sign in") && (
                          <p>
                            <a
                              href="/signin-with-chatgpt?return_to=/"
                              target="_top"
                            >
                              Sign in to continue discovery
                            </a>
                          </p>
                        )}
                        {discovery.retryAt && (
                          <p>
                            Try again after{" "}
                            {new Date(discovery.retryAt).toLocaleTimeString(
                              [],
                              { hour: "numeric", minute: "2-digit" },
                            )}
                            . Saved projects and the starter collection are
                            still available.
                          </p>
                        )}
                        <button
                          className="text-button"
                          onClick={discovery.retry}
                        >
                          Try again <ArrowUpRight size={14} />
                        </button>
                      </div>
                    ) : discovery.data?.incomplete ? (
                      <span>
                        The source returned partial results. Try a more specific
                        search.
                      </span>
                    ) : discovery.data?.query ? (
                      <span>
                        Searching public project names and descriptions for “
                        {discovery.data.query}”.
                      </span>
                    ) : (
                      <span>
                        {source === "github" && license === "any"
                          ? "Start with community favorites in self-hosted software, or search for anything."
                          : "Explore public projects from this source."}
                      </span>
                    )}
                  </div>
                )}
                {results.length ? (
                  <div className="project-grid">
                    {results.map((p) => (
                      <article className="project-card" key={p.id}>
                        <div className="card-image">
                          <button
                            className="art-button"
                            onClick={() => setDetail(p)}
                            aria-label={`Explore ${p.name}`}
                          >
                            <ProjectVisual project={p} />
                          </button>
                          <button
                            className={`save-button ${state.saved.includes(p.id) ? "saved" : ""}`}
                            aria-pressed={state.saved.includes(p.id)}
                            aria-label={`${state.saved.includes(p.id) ? "Unsave" : "Save"} ${p.name}`}
                            onClick={() => toggle(p.id, "saved")}
                          >
                            <Bookmark
                              size={17}
                              fill={
                                state.saved.includes(p.id)
                                  ? "currentColor"
                                  : "none"
                              }
                            />
                          </button>
                          <span className="image-tag">{p.category}</span>
                        </div>
                        <div className="card-body">
                          <div className="card-title">
                            <button onClick={() => setDetail(p)}>
                              <h3>{p.title}</h3>
                            </button>
                            <ArrowUpRight size={17} />
                          </div>
                          <p>{p.description}</p>
                          <div className="card-context">
                            <span>Setup needs review</span>
                            {p.replaces?.length ? (
                              <span>
                                Alternative to{" "}
                                {p.replaces.slice(0, 2).join(", ")} · reported
                              </span>
                            ) : null}
                          </div>
                          <div className="project-provenance">
                            <span>
                              {p.origin === "gitlab"
                                ? "GitLab"
                                : p.origin === "github"
                                  ? "GitHub"
                                  : "Starter"}
                            </span>
                            <span>{p.license ?? "License unreviewed"}</span>
                          </div>
                          <div className="card-footer">
                            <span>
                              <span className={`project-dot ${p.art}`} />
                              {p.name}
                            </span>
                            <button
                              className={`add-project ${state.selected.includes(p.id) ? "is-added" : ""}`}
                              onClick={() =>
                                intent === "remix"
                                  ? toggle(p.id, "selected")
                                  : setDetail(p)
                              }
                              aria-pressed={
                                intent === "remix"
                                  ? state.selected.includes(p.id)
                                  : undefined
                              }
                              aria-label={
                                intent === "remix"
                                  ? `${state.selected.includes(p.id) ? "Remove" : "Add"} ${p.name} ${state.selected.includes(p.id) ? "from" : "to"} workspace`
                                  : `Explore ${intent === "contribute" ? "contributing to " : ""}${p.name}`
                              }
                            >
                              {state.selected.includes(p.id) ? (
                                <Check size={16} />
                              ) : (
                                <Plus size={16} />
                              )}
                              <span>
                                {intent === "use"
                                  ? "Explore project"
                                  : intent === "contribute"
                                    ? "Explore contributing"
                                    : state.selected.includes(p.id)
                                      ? "Added"
                                      : "Add to idea"}
                              </span>
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : !discovery.loading &&
                  !(
                    view === "explore" &&
                    discoveryMode === "live" &&
                    discovery.error
                  ) ? (
                  <div className="empty-state">
                    <Search size={28} />
                    <h3>
                      {view === "saved" && !state.saved.length
                        ? "Keep something for later."
                        : "A different search could be the start."}
                    </h3>
                    <p>
                      {view === "saved" && !state.saved.length
                        ? "Use the bookmark on any project to save it here."
                        : "Try another search, load another page, or relax your filters. Some developer projects are hidden unless For tinkerers is on. Setup and skill ratings may still be unreviewed."}
                    </p>
                    <button
                      className="primary-button"
                      onClick={() => {
                        if (view === "saved" && !state.saved.length)
                          setView("explore");
                        else {
                          setPrompt(query);
                          openWorkspace();
                        }
                      }}
                    >
                      {view === "saved" && !state.saved.length
                        ? "Explore projects"
                        : "Take your idea to the workspace"}
                      <ArrowUpRight size={16} />
                    </button>
                  </div>
                ) : null}
                {view === "explore" &&
                  discoveryMode === "live" &&
                  discovery.data?.hasMore && (
                    <div className="load-more">
                      <button
                        className="outline-button"
                        onClick={discovery.loadMore}
                        disabled={discovery.loading}
                      >
                        {discovery.loading
                          ? "Finding more…"
                          : "Explore more projects"}
                        <Plus size={15} />
                      </button>
                      <span>
                        Page {discovery.data.page} · up to 10 pages per search
                      </span>
                    </div>
                  )}
                {results.some(
                  (p) =>
                    p.origin !== "gitlab" &&
                    !p.thumbnail &&
                    !attemptedPreviews.current.has(p.id),
                ) && (
                  <div className="preview-enrichment">
                    <button
                      className="text-button"
                      onClick={() => void loadPreviews()}
                      disabled={previewsLoading}
                    >
                      {previewsLoading
                        ? "Looking for project images…"
                        : "Find more documentation previews"}
                      <ArrowUpRight size={14} />
                    </button>
                    <span>
                      Checks three projects at a time. Missing images keep an
                      illustrated fallback.
                    </span>
                  </div>
                )}
                <div className="catalog-bottom">
                  <span className="tiny-flower">✳</span>
                  <h3>Your next idea is out there.</h3>
                  <p>
                    Discover public projects. Collect the pieces that inspire
                    you.
                    <br />
                    Then tell us what you’d like to make your own.
                  </p>
                  <button className="text-button" onClick={openWorkspace}>
                    What would you like to make? <ArrowUpRight size={16} />
                  </button>
                </div>
              </section>
            </>
          ) : (
            <section className="workspace">
              <div className="workspace-header">
                <div>
                  <button
                    className="back-link"
                    onClick={() => setView("explore")}
                  >
                    <ArrowLeft size={15} />
                    Back to exploring
                  </button>
                  <h1>
                    Your next <em>something.</em>
                  </h1>
                  <p>
                    Bring an idea. Borrow a starting point. See where it goes.
                  </p>
                </div>
                <button className="outline-button" onClick={exportNotes}>
                  <Download size={16} />
                  Export notes
                </button>
              </div>
              <div className="workspace-layout">
                <div className="conversation">
                  <div className="conversation-bar">
                    <span>
                      <Sparkles size={16} />
                      Idea workspace
                    </span>
                    <span className="sample-label">Planning prototype</span>
                  </div>
                  <div
                    className="messages"
                    role="log"
                    aria-label="Workspace conversation"
                    aria-live="polite"
                  >
                    {!state.messages.length && (
                      <div className="conversation-empty">
                        <span className="conversation-mark">✳</span>
                        <h2>
                          What if you could
                          <br />
                          make it your own?
                        </h2>
                        <p>
                          Describe something you wish existed, or select
                          projects to bring together.
                        </p>
                        <div className="prompt-suggestions">
                          {[
                            "I want to build LED lighting software",
                            "A private space for my family’s photos",
                            "How could I combine my selected projects?",
                          ].map((s) => (
                            <button
                              key={s}
                              onClick={() => submit(undefined, s)}
                            >
                              {s}
                              <ArrowUpRight size={15} />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {state.messages.map((m) => (
                      <div className={`message ${m.role}`} key={m.id}>
                        {m.role === "assistant" && (
                          <span className="message-label">
                            <Sparkles size={14} />
                            Workspace guide · no AI connected
                          </span>
                        )}
                        <p>{m.text}</p>
                        {m.role === "user" && (
                          <button
                            className="text-button"
                            onClick={() => searchIdea(m.text)}
                          >
                            Find foundations for this idea <Search size={14} />
                          </button>
                        )}
                        {m.projectIds?.length ? (
                          <div className="message-projects">
                            {m.projectIds.map((id) => {
                              const p = projects.find((p) => p.id === id);
                              return p ? (
                                <button key={id} onClick={() => setDetail(p)}>
                                  <span className={`project-dot ${p.art}`} />
                                  {p.name}
                                  <ArrowUpRight size={14} />
                                </button>
                              ) : null;
                            })}
                          </div>
                        ) : null}
                      </div>
                    ))}
                    <div ref={end} />
                  </div>
                  <form className="composer" onSubmit={submit}>
                    <label className="sr-only" htmlFor="idea">
                      Describe your idea or a change
                    </label>
                    <textarea
                      id="idea"
                      ref={composer}
                      value={prompt}
                      maxLength={6000}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="I want to make…"
                      rows={3}
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          !e.shiftKey &&
                          !e.nativeEvent.isComposing
                        ) {
                          e.preventDefault();
                          submit();
                        }
                      }}
                    />
                    <div className="composer-footer">
                      <span>
                        {selected.length
                          ? `${selected.length} project${selected.length === 1 ? "" : "s"} in your idea`
                          : "Start anywhere. You can add projects later."}
                      </span>
                      <button
                        type="submit"
                        disabled={!ready || !prompt.trim()}
                        aria-label="Send idea"
                      >
                        <ArrowUp size={19} />
                      </button>
                    </div>
                  </form>
                  <p className="workspace-disclosure">
                    Ideas are saved in this browser. AI editing and project
                    execution are not connected yet.
                  </p>
                </div>
                <aside className="foundations">
                  <div className="foundation-heading">
                    <h2>
                      Your starting points <span>{selected.length}</span>
                    </h2>
                    <Layers3 size={17} />
                  </div>
                  <p>
                    One project is a foundation.
                    <br />A few together could be something new.
                  </p>
                  {selected.length ? (
                    selected.map((p) => (
                      <div className="foundation-card" key={p.id}>
                        <button
                          className="foundation-art"
                          onClick={() => setDetail(p)}
                          aria-label={`View ${p.name}`}
                        >
                          <ProjectArt kind={p.art} />
                        </button>
                        <div>
                          <button
                            className="foundation-name"
                            onClick={() => setDetail(p)}
                          >
                            {p.name}
                          </button>
                          <span>{p.category}</span>
                        </div>
                        <button
                          className="icon-button"
                          aria-label={`Remove ${p.name} from workspace`}
                          onClick={() => toggle(p.id, "selected")}
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="foundation-empty">
                      <Plus size={24} />
                      <strong>A little room for possibility.</strong>
                      <p>
                        Add projects while you explore. They’ll show up here.
                      </p>
                    </div>
                  )}
                  <button
                    className="outline-button full-width"
                    onClick={() => setView("explore")}
                  >
                    <Plus size={16} />
                    Find a starting point
                  </button>
                  {selected.length > 1 && (
                    <button
                      className="primary-button full-width combine-button"
                      onClick={() =>
                        submit(
                          undefined,
                          "How could I combine these projects to make something new?",
                        )
                      }
                    >
                      <Sparkles size={16} />
                      Explore this combination
                    </button>
                  )}
                  <div className="readiness-note">
                    <Lightbulb size={18} />
                    <p>
                      These projects need preparation before they can run here.
                      Adding one saves a reference, not a running copy.
                    </p>
                  </div>
                  {state.messages.length > 0 && (
                    <button
                      className="reset-button"
                      onClick={() => setInfo("reset")}
                    >
                      <Trash2 size={14} />
                      Clear conversation
                    </button>
                  )}
                </aside>
              </div>
            </section>
          )}
        </main>
        <footer className="page-footer">
          <span>Built on open possibilities.</span>
          <span>
            OpenSorts <span className="footer-star">✳</span> Make it your own.
          </span>
        </footer>
      </div>
      {selected.length > 0 && view !== "workspace" && (
        <div className="selection-tray">
          <span className="tray-icon">
            <Layers3 size={21} />
          </span>
          <div>
            <strong>
              {selected.length} starting point{selected.length === 1 ? "" : "s"}
            </strong>
            <span>
              {selected
                .slice(0, 3)
                .map((p) => p.name)
                .join(" + ")}
              {selected.length > 3 ? ` + ${selected.length - 3} more` : ""}
            </span>
          </div>
          <button className="primary-button" onClick={openWorkspace}>
            {selected.length > 1 ? "Bring them together" : "Make it yours"}
            <ArrowUpRight size={17} />
          </button>
          <button
            className="icon-button"
            aria-label="Clear project selections"
            onClick={() => setState((s) => ({ ...s, selected: [] }))}
          >
            <X size={17} />
          </button>
        </div>
      )}
      <div role="status" className={`toast ${notice ? "visible" : ""}`}>
        {notice}
      </div>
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
              <ProjectVisual project={detail} />
              <button
                className="dialog-close"
                aria-label="Close project details"
                onClick={() => setDetail(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="detail-body">
              <div className="eyebrow">
                {detail.category} / {detail.name}
              </div>
              <h2 id="detail-title">{detail.title}</h2>
              <p className="detail-description">{detail.description}</p>
              <div className="cross-listings">
                {(detail.categoryIds ?? []).map((id) => {
                  const c = taxonomy.find((c) => c.id === id);
                  return c ? (
                    <button
                      key={id}
                      onClick={() => {
                        setDetail(null);
                        chooseCategory(c.name);
                        setView("explore");
                      }}
                    >
                      {c.name}
                      <ArrowUpRight size={12} />
                    </button>
                  ) : null;
                })}
              </div>
              {detail.origin && (
                <p className="metadata-note">
                  Maintainer description ·{" "}
                  {detail.origin === "gitlab" ? "GitLab" : "GitHub"}. Browsing
                  topic inferred from metadata.
                </p>
              )}
              <h3>A starting point for…</h3>
              <ul>
                {detail.possibilities.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <div className="detail-warning">
                <Lightbulb size={19} />
                <div>
                  <strong>Needs preparation</strong>
                  <p>
                    {detail.requirements} This prototype saves project
                    references. It does not run or change this software yet.
                  </p>
                </div>
              </div>
              <div className="source-info">
                <span>Original project</span>
                <a
                  href={detail.source}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {detail.repo}
                  <ExternalLink size={14} />
                </a>
                <small>
                  Source rights and compatibility must be reviewed before reuse.
                </small>
                <div className="source-facts">
                  <span>
                    License summary
                    <strong>
                      {licenseSummary(
                        detail.evidence?.license ?? detail.license,
                      )}
                    </strong>
                  </span>
                  <span>
                    Effort to start<strong>Not reviewed</strong>
                  </span>
                  <span>
                    Skill level<strong>Not reviewed</strong>
                  </span>
                  {detail.platformHints?.length ? (
                    <span>
                      Platform clues · inferred
                      <strong>{detail.platformHints.join(", ")}</strong>
                    </span>
                  ) : null}
                  <span>
                    Reported license{" "}
                    <strong>
                      {detail.evidence?.license ??
                        detail.license ??
                        "Not identified"}
                    </strong>
                  </span>
                  <span>
                    Source{" "}
                    <strong>
                      {detail.origin === "gitlab" ? "GitLab" : "GitHub"}
                    </strong>
                  </span>
                  {detail.updatedAt && (
                    <span>
                      Last activity{" "}
                      <strong>{detail.updatedAt.slice(0, 10)}</strong>
                    </span>
                  )}
                </div>
                {detail.thumbnail && (
                  <a
                    className="thumbnail-credit"
                    href={detail.thumbnail.creditUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Preview credit and original documentation{" "}
                    <ExternalLink size={13} />
                  </a>
                )}
                {detail.origin !== "gitlab" && (
                  <button
                    className="outline-button"
                    onClick={inspectSource}
                    disabled={inspecting}
                  >
                    {inspecting
                      ? "Checking source snapshot…"
                      : detail.evidence
                        ? "Refresh source evidence"
                        : "Check source snapshot & license"}
                    <ExternalLink size={14} />
                  </button>
                )}
                {inspectionError && (
                  <p className="inspection-error" role="status">
                    {inspectionError}
                  </p>
                )}
                {detail.origin === "gitlab" && (
                  <small>
                    GitLab source pinning and preview extraction are not
                    connected yet. Use the original project link to review its
                    files and license.
                  </small>
                )}
                {detail.evidence && (
                  <div className="source-evidence">
                    <strong>Source snapshot recorded</strong>
                    <a
                      href={`${detail.source}/tree/${detail.evidence.revision}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Revision {detail.evidence.revision.slice(0, 12)}{" "}
                      <ExternalLink size={12} />
                    </a>
                    <small>
                      Checked {detail.evidence.checkedAt.slice(0, 10)}. This
                      records files and metadata; it does not establish
                      compatibility or permission for your use.
                    </small>
                    {detail.evidence.licensePath ? (
                      <a
                        href={`${detail.source}/blob/${detail.evidence.revision}/${detail.evidence.licensePath.split("/").map(encodeURIComponent).join("/")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Read license at this revision <ExternalLink size={12} />
                      </a>
                    ) : (
                      <small>
                        No license file was returned by GitHub’s license
                        endpoint. Review the source manually.
                      </small>
                    )}
                    {detail.evidence.readmePath && (
                      <details>
                        <summary>Read documentation excerpt</summary>
                        <pre>
                          {detail.evidence.readmeExcerpt ??
                            "Documentation text was unavailable."}
                        </pre>
                        <a
                          href={`${detail.source}/blob/${detail.evidence.revision}/${detail.evidence.readmePath.split("/").map(encodeURIComponent).join("/")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Read full documentation <ExternalLink size={12} />
                        </a>
                      </details>
                    )}
                  </div>
                )}
              </div>
              <div className="detail-actions">
                <button
                  className="primary-button"
                  onClick={() => {
                    if (!state.selected.includes(detail.id))
                      toggle(detail.id, "selected");
                    setDetail(null);
                    openWorkspace();
                  }}
                >
                  Start an idea with {detail.name}
                  <ArrowUpRight size={16} />
                </button>
                <button
                  className="outline-button"
                  onClick={() => toggle(detail.id, "saved")}
                >
                  <Bookmark size={16} />
                  {state.saved.includes(detail.id) ? "Saved" : "Save for later"}
                </button>
              </div>
            </div>
          </>
        )}
      </dialog>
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
          className="dialog-close"
          aria-label="Close dialog"
          onClick={() => setInfo(null)}
        >
          <X size={20} />
        </button>
        {info === "categories" ? (
          <>
            <span className="eyebrow">FIND YOUR KIND OF POSSIBILITY</span>
            <h2 id="info-title">What would you like to make?</h2>
            <p>
              Browse by your goal. Projects can belong in more than one place.
            </p>
            <div className="outcome-grid">
              {taxonomy.map((c) => (
                <button key={c.id} onClick={() => chooseCategory(c.name)}>
                  <strong>
                    {c.name}
                    <ArrowUpRight size={15} />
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
              className="text-button"
              onClick={() => chooseCategory("Everything")}
            >
              Explore everything <ArrowUpRight size={14} />
            </button>
          </>
        ) : info === "plans" ? (
          <>
            <span className="eyebrow">ROOM TO GROW</span>
            <h2 id="info-title">
              Same possibilities.
              <br />
              Different ways to build.
            </h2>
            <p>
              Planned tiers. Pricing, allowances, and provider connections are
              not available in this prototype.
            </p>
            <div className="plan-list">
              {[
                [
                  "Free",
                  "A place to start",
                  "Discovery and a daily allowance for supported changes.",
                ],
                [
                  "Pro",
                  "Keep the ideas coming",
                  "Platform-funded AI and managed cloud workspaces with explicit usage budgets.",
                ],
                [
                  "Dev / Connected",
                  "Bring your own resources",
                  "Our workflow and workspace, with supported external AI connections. Hosting is accounted for separately.",
                ],
              ].map(([name, title, body]) => (
                <div key={name}>
                  <span>{name}</span>
                  <strong>{title}</strong>
                  <p>{body}</p>
                </div>
              ))}
            </div>
          </>
        ) : info === "reset" ? (
          <>
            <h2 id="info-title">Clear this conversation?</h2>
            <p>
              Your selected and saved projects will stay. Export your notes
              first if you want to keep the conversation.
            </p>
            <div className="detail-actions">
              <button className="outline-button" onClick={exportNotes}>
                <Download size={16} />
                Export notes
              </button>
              <button
                className="primary-button"
                onClick={() => {
                  setState((s) => ({ ...s, messages: [] }));
                  setInfo(null);
                }}
              >
                Clear conversation
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="eyebrow">A DIFFERENT STARTING POINT</span>
            <h2 id="info-title">
              Your idea.
              <br />
              An open world to build on.
            </h2>
            <p>
              Explore existing software, choose a few foundations, and describe
              what you want to make. OpenSorts is being built to handle the
              development work around that conversation.
            </p>
            <ol className="how-list">
              <li>
                <strong>Find a spark.</strong> Browse live public projects or
                explore the starter collection. Choose a source, topic, or
                reported license.
              </li>
              <li>
                <strong>Bring it together.</strong> Add one or several projects
                to your workspace.
              </li>
              <li>
                <strong>Shape your idea.</strong> Save requests, find
                foundations, and export your notes.
              </li>
            </ol>
            <div className="detail-warning">
              <Lightbulb size={18} />
              <p>
                This version has live public discovery and browser-local saving.
                The workspace guide uses templates. AI, code editing, cloud
                execution, accounts, and billing are not connected. Avoid
                entering secrets or private data.
              </p>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
