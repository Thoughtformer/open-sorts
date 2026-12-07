/**
 * Frozen versioned frontend/backend contract for OpenSorts intent-first discovery.
 *
 * Route: POST /api/discover/intent (authenticated Sites visitor gate)
 * Ownership: Contract frozen by Gemini (Phase R0); backend implemented by Codex;
 * frontend consumer implemented by Gemini in Phase R2.
 *
 * Non-negotiable invariants:
 * - Return 0..3 recommendations; never pad weak/noisy results to hit 3.
 * - Keep live forge fallback candidates explicitly labeled "live-provisional"
 *   until pinned/indexed.
 * - Separate verified pinned license-file evidence from unverified forge-reported
 *   metadata; never equate public visibility with reuse clearance.
 * - Return optional debug top-15 data only when requested by an authenticated
 *   caller and authorized by the server.
 */

import type { Project } from "../lib/catalog";

export const DISCOVER_INTENT_CONTRACT_VERSION = "2026-11-27.v1" as const;
export const DISCOVER_INTENT_MAX_CHARS = 600 as const;
export const DISCOVER_INTENT_MAX_RECOMMENDATIONS = 3 as const;
export const DISCOVER_INTENT_MAX_DEBUG_CANDIDATES = 15 as const;

export type DiscoverIntentMode = "default" | "index-only";

export type DiscoverIntentLicenseFilter =
  | "any"
  | "cc0-1.0"
  | "mit"
  | "apache-2.0"
  | "gpl-3.0";

export type DiscoverIntentRequest = {
  intent: string;
  mode?: DiscoverIntentMode;
  license?: DiscoverIntentLicenseFilter;
  includeLibraries?: boolean;
  /** Optional authenticated diagnostic mode returning up to 15 pre-cut candidates. */
  debug?: boolean;
};

export type IntentRequirementKind =
  | "core"
  | "component"
  | "data"
  | "constraint";

export type IntentRequirement = {
  /** Stable short identifier within the response, e.g. "R1", "R2". */
  id: string;
  /** Ordinary-language statement of the extracted user need or constraint. */
  text: string;
  kind: IntentRequirementKind;
};

export type IntentRecommendationRole =
  | "base"
  | "component"
  | "data-source"
  | "reference";

export type IntentEvidenceField =
  | "name"
  | "description"
  | "topics"
  | "readme"
  | "harvest-catalog";

export type IntentEvidence = {
  field: IntentEvidenceField;
  /** Verbatim or tightly bounded plain-text snippet backing the recommendation. */
  snippet: string;
  requirementIds: string[];
  /** Immutable 40-char commit SHA when backed by a pinned snapshot. */
  revision?: string;
  sourceUrl?: string;
};

export type RightsStatus =
  | "verified-cc0"
  | "verified-permissive"
  | "verified-copyleft"
  | "reported-only"
  | "unknown";

export type RightsBasis = "pinned-license-file" | "forge-metadata" | "none";

export type RightsEvidence = {
  /** Canonical SPDX identifier (e.g. "MIT", "CC0-1.0", "AGPL-3.0") or null. Never "NOASSERTION". */
  spdxId: string | null;
  status: RightsStatus;
  basis: RightsBasis;
  /** Present only when basis === "pinned-license-file". */
  checkedRevision?: string;
  licenseUrl?: string;
  /** Conditional plain-language summary; never a blanket reuse or combination clearance. */
  summary: string;
};

export type RecommendationSourceStatus = "indexed" | "live-provisional";

export type RecommendationReadiness =
  | "make-it-yours"
  | "continue-with-ai-tool"
  | "needs-preparation";

export type IntentRecommendation = {
  project: Project;
  role: IntentRecommendationRole;
  /** Plain-language explanation strictly derived from matched requirements and evidence. */
  fitSummary: string;
  matchedRequirementIds: string[];
  evidence: IntentEvidence[];
  rights: RightsEvidence;
  /** Live forge fallback results remain "live-provisional" until pinned/indexed. */
  sourceStatus: RecommendationSourceStatus;
  readiness: RecommendationReadiness;
  caveats: string[];
  confidence: "high" | "medium";
};

export type UnresolvedGapReason =
  | "no-indexed-match"
  | "hardware-required"
  | "native-runtime"
  | "api-restricted"
  | "rights-unclear"
  | "external-data-source";

export type UnresolvedGap = {
  requirementId: string;
  label: string;
  reason: UnresolvedGapReason;
  explanation: string;
};

export type DiscoverIntentSourcePath =
  | "index-only"
  | "index+live-provisional"
  | "live-provisional-only"
  | "index-during-429";

export type DiscoverIntentTimingsMs = {
  total: number;
  plan: number;
  indexQuery: number;
  liveFallback: number;
  rerank: number;
};

export type DiscoverIntentUpstreamStats = {
  githubCalls: number;
  gitlabCalls: number;
  cacheHits: number;
  throttled: boolean;
  retryAt?: string;
};

export type DiscoverIntentMeta = {
  contractVersion: typeof DISCOVER_INTENT_CONTRACT_VERSION;
  corpusVersion: string;
  corpusSize: number;
  mode: DiscoverIntentMode;
  sourcePath: DiscoverIntentSourcePath;
  extractedTerms: string[];
  timingsMs: DiscoverIntentTimingsMs;
  upstream: DiscoverIntentUpstreamStats;
};

export type DebugCandidateKind =
  | "app"
  | "library"
  | "list"
  | "notebook"
  | "unknown";

export type DebugCandidate = {
  rank: number;
  repo: string;
  sourceUrl: string;
  sourceStatus: RecommendationSourceStatus;
  kindSignal: DebugCandidateKind;
  ftsScore: number | null;
  finalScore: number;
  matchedTerms: string[];
  penalties: string[];
  selectedRole?: IntentRecommendationRole;
  excludedReason?: string;
};

export type DiscoverIntentDebug = {
  indexQuery: string;
  liveQueries: string[];
  /** Up to 15 pre-cut candidates for recall-vs-ranking diagnosis. */
  topCandidates: DebugCandidate[];
};

export type DiscoverIntentResponse = {
  requirements: IntentRequirement[];
  /** 0..3 strongly relevant recommendations. */
  recommendations: IntentRecommendation[];
  unresolvedGaps: UnresolvedGap[];
  meta: DiscoverIntentMeta;
  /** Present only when request.debug === true for an authorized authenticated caller. */
  debug?: DiscoverIntentDebug;
};

export type DiscoverIntentErrorResponse = {
  error: string;
  retryAt?: string;
  contractVersion?: typeof DISCOVER_INTENT_CONTRACT_VERSION;
};

/**
 * Small public contract fixture (non-sealed example) for frontend/backend schema
 * validation and UI development before live index seeding completes.
 */
export const discoverIntentPublicFixture: DiscoverIntentResponse = {
  requirements: [
    {
      id: "R1",
      text: "Browser-based music synthesizer with playable instrument profiles",
      kind: "core",
    },
    {
      id: "R2",
      text: "No external audio sample files or backend server required",
      kind: "constraint",
    },
    {
      id: "R3",
      text: "Connect a physical MIDI keyboard over USB",
      kind: "component",
    },
  ],
  recommendations: [
    {
      project: {
        id: "github:keithwhor/audiosynth",
        name: "AudioSynth",
        title: "AudioSynth",
        description:
          "Dynamic waveform audio synthesizer written in JavaScript with built-in piano, organ, acoustic, and EDM sound profiles.",
        category: "Make Music & Audio",
        art: "audio",
        repo: "keithwhor/audiosynth",
        source: "https://github.com/keithwhor/audiosynth",
        origin: "github",
        license: "MIT",
        stars: 616,
        keywords: ["audio", "synth", "javascript", "music"],
        possibilities: [
          "Customize instrument voice, octave, and note duration in an isolated browser preview.",
        ],
        requirements:
          "Runs in an isolated browser preview using pinned MIT upstream code.",
        evidence: {
          revision: "d6eb4b0fa567ee276bfc6bda682dcba4dae7afe1",
          checkedAt: "2026-11-26T00:00:00.000Z",
          license: "MIT",
          licensePath: "LICENSE",
          readmePath: "README.md",
          readmeExcerpt:
            "JS Dynamic Waveform Audio Synthesizer with piano, organ, acoustic, and edm profiles.",
        },
      },
      role: "base",
      fitSummary:
        "Synthesizes piano, organ, acoustic, and EDM sounds mathematically in the browser with zero external audio files.",
      matchedRequirementIds: ["R1", "R2"],
      evidence: [
        {
          field: "readme",
          snippet:
            "JS Dynamic Waveform Audio Synthesizer with piano, organ, acoustic, and edm profiles.",
          requirementIds: ["R1", "R2"],
          revision: "d6eb4b0fa567ee276bfc6bda682dcba4dae7afe1",
          sourceUrl:
            "https://github.com/keithwhor/audiosynth/blob/d6eb4b0fa567ee276bfc6bda682dcba4dae7afe1/README.md",
        },
      ],
      rights: {
        spdxId: "MIT",
        status: "verified-permissive",
        basis: "pinned-license-file",
        checkedRevision: "d6eb4b0fa567ee276bfc6bda682dcba4dae7afe1",
        licenseUrl:
          "https://github.com/keithwhor/audiosynth/blob/d6eb4b0fa567ee276bfc6bda682dcba4dae7afe1/LICENSE",
        summary:
          "MIT license file verified at pinned revision; keep copyright and license notice when reusing or exporting.",
      },
      sourceStatus: "indexed",
      readiness: "make-it-yours",
      caveats: [
        "Does not include built-in Web MIDI hardware device bindings.",
      ],
      confidence: "high",
    },
  ],
  unresolvedGaps: [
    {
      requirementId: "R3",
      label: "USB MIDI hardware input",
      reason: "hardware-required",
      explanation:
        "Connecting a physical USB MIDI keyboard requires browser Web MIDI permissions and testing with real hardware.",
    },
  ],
  meta: {
    contractVersion: DISCOVER_INTENT_CONTRACT_VERSION,
    corpusVersion: "fixture-v1",
    corpusSize: 1,
    mode: "index-only",
    sourcePath: "index-only",
    extractedTerms: ["browser", "music", "synthesizer", "midi"],
    timingsMs: {
      total: 18,
      plan: 2,
      indexQuery: 11,
      liveFallback: 0,
      rerank: 5,
    },
    upstream: {
      githubCalls: 0,
      gitlabCalls: 0,
      cacheHits: 0,
      throttled: false,
    },
  },
};
