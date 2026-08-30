import { dayKey } from "./attendance"

export type KVStore = {
  get: (key: string) => unknown
  set: (key: string, value: unknown) => void
}

export type GitHubEvent = {
  type?: string
  created_at?: string
}

export type GitHubCache = {
  fetchedOn: string
  timestamps: number[]
}

const CACHE_KEY = "github.activity"
const RETAIN_DAYS = 60
const PAGES = 3
const PAGE_SIZE = 100

export const TRACKED_EVENT_TYPES: ReadonlySet<string> = new Set([
  "PushEvent",
  "CommitCommentEvent",
  "DiscussionCommentEvent",
  "IssueCommentEvent",
  "PullRequestReviewCommentEvent",
])

export function activityTimestamps(events: readonly GitHubEvent[], now: Date, retainDays = RETAIN_DAYS): number[] {
  const parsed = events
    .filter((event) => event.type !== undefined && TRACKED_EVENT_TYPES.has(event.type))
    .map((event) => new Date(event.created_at ?? "").getTime())
  return pruneTimestamps(parsed, now, retainDays)
}

export function pruneTimestamps(timestamps: readonly number[], now: Date, retainDays = RETAIN_DAYS): number[] {
  const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - retainDays).getTime()
  return Array.from(new Set(timestamps))
    .filter((time) => Number.isFinite(time) && time >= cutoff)
    .sort((a, b) => a - b)
}

export function readGitHubCache(kv: KVStore): GitHubCache | undefined {
  const value = kv.get(CACHE_KEY)
  if (typeof value !== "object" || value === null) return undefined
  const cache = value as Partial<GitHubCache>
  if (typeof cache.fetchedOn !== "string" || !Array.isArray(cache.timestamps)) return undefined
  if (!cache.timestamps.every((time) => typeof time === "number" && Number.isFinite(time))) return undefined
  return { fetchedOn: cache.fetchedOn, timestamps: cache.timestamps }
}

export function writeGitHubCache(kv: KVStore, cache: GitHubCache) {
  kv.set(CACHE_KEY, cache)
}

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>

export async function fetchPublicEvents(user: string, fetchFn: FetchLike = fetch): Promise<GitHubEvent[]> {
  const events: GitHubEvent[] = []
  for (let page = 1; page <= PAGES; page++) {
    const url = `https://api.github.com/users/${encodeURIComponent(user)}/events/public?per_page=${PAGE_SIZE}&page=${page}`
    const response = await fetchFn(url, {
      headers: {
        accept: "application/vnd.github+json",
        "user-agent": "opencode-productivity-tracker",
      },
    })
    if (!response.ok) throw new Error(`GitHub API returned ${response.status}`)
    const batch = (await response.json()) as GitHubEvent[]
    if (!Array.isArray(batch)) throw new Error("Unexpected GitHub API response")
    events.push(...batch)
    if (batch.length < PAGE_SIZE) break
  }
  return events
}

export async function githubActivityTimestamps(input: {
  user: string
  now: Date
  kv: KVStore
  fetchFn?: FetchLike
}): Promise<number[]> {
  const today = dayKey(input.now)
  const cached = readGitHubCache(input.kv)
  if (cached?.fetchedOn === today) return cached.timestamps
  try {
    const events = await fetchPublicEvents(input.user, input.fetchFn)
    const timestamps = pruneTimestamps(
      [...(cached?.timestamps ?? []), ...activityTimestamps(events, input.now)],
      input.now,
    )
    writeGitHubCache(input.kv, { fetchedOn: today, timestamps })
    return timestamps
  } catch {
    return cached?.timestamps ?? []
  }
}
