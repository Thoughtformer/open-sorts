import {
  contextualTutorialStepIds,
  type ContextualTutorialStepId,
} from "./onboarding-steps.ts";

export const tutorialSeenStorageKey = "opensorts-tutorial-seen-v1";

export type TutorialSeenMap = Partial<Record<ContextualTutorialStepId, true>>;

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

const VALID_TUTORIAL_IDS = new Set<string>(contextualTutorialStepIds);

function getDefaultStorage(): StorageLike | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

export function parseTutorialSeenMap(raw: string | null): TutorialSeenMap {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const result: TutorialSeenMap = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (value === true && VALID_TUTORIAL_IDS.has(key)) {
        result[key as ContextualTutorialStepId] = true;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function readTutorialSeen(
  storage: StorageLike | null = getDefaultStorage(),
): { available: boolean; seen: TutorialSeenMap } {
  if (!storage) return { available: false, seen: {} };
  try {
    const raw = storage.getItem(tutorialSeenStorageKey);
    return { available: true, seen: parseTutorialSeenMap(raw) };
  } catch {
    return { available: false, seen: {} };
  }
}

export function markTutorialSeen(
  stepId: ContextualTutorialStepId,
  storage: StorageLike | null = getDefaultStorage(),
): { available: boolean; seen: TutorialSeenMap } {
  const current = readTutorialSeen(storage);
  if (!current.available || !storage) {
    return { available: false, seen: {} };
  }
  const next: TutorialSeenMap = { ...current.seen, [stepId]: true };
  try {
    storage.setItem(tutorialSeenStorageKey, JSON.stringify(next));
    return { available: true, seen: next };
  } catch {
    return { available: false, seen: {} };
  }
}

export function resetTutorialSeen(
  storage: StorageLike | null = getDefaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(tutorialSeenStorageKey);
    return true;
  } catch {
    return false;
  }
}

export type TutorialQueueState = {
  active: ContextualTutorialStepId | null;
  queue: ContextualTutorialStepId[];
};

/**
 * Enqueues a contextual tip only when storage is available, the tip has not
 * been seen yet, and it is not already active or queued. Never stacks modals.
 */
export function enqueueTutorialTip(
  state: TutorialQueueState,
  stepId: ContextualTutorialStepId,
  seen: TutorialSeenMap,
  storageAvailable: boolean,
): TutorialQueueState {
  if (!storageAvailable) return state;
  if (seen[stepId]) return state;
  if (state.active === stepId || state.queue.includes(stepId)) return state;
  if (!state.active) {
    return { active: stepId, queue: state.queue };
  }
  return { active: state.active, queue: [...state.queue, stepId] };
}

export function dismissActiveTutorialTip(
  state: TutorialQueueState,
): TutorialQueueState {
  const [next, ...rest] = state.queue;
  return { active: next ?? null, queue: rest };
}
