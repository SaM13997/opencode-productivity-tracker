import { describe, expect, test } from "bun:test"
import {
  activityTimestamps,
  githubActivityTimestamps,
  pruneTimestamps,
  type FetchLike,
  type GitHubCache,
  type KVStore,
} from "../src/github"

function memoryKV(initial?: Record<string, unknown>): KVStore {
  const data = new Map<string, unknown>(Object.entries(initial ?? {}))
  return {
    get: (key) => data.get(key),
    set: (key, value) => {
      data.set(key, value)
    },
  }
}

const NOW = new Date(2026, 7, 28, 12)
const RECENT = Date.UTC(2026, 7, 27, 9, 30)
const MID = Date.UTC(2026, 6, 14, 9, 30)
const OLD = Date.UTC(2026, 4, 30, 9, 30)

function event(type: string, createdAt: string) {
  return { type, created_at: createdAt }
}

function okResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200 })
}

describe("activityTimestamps", () => {
  test("keeps only commits and comment events inside the window", () => {
    const timestamps = activityTimestamps(
      [
        event("PushEvent", "2026-08-27T09:30:00Z"),
        event("CreateEvent", "2026-08-27T09:30:00Z"),
        event("CommitCommentEvent", "2026-05-30T09:30:00Z"),
        event("IssueCommentEvent", "not-a-date"),
      ],
      NOW,
    )
    expect(timestamps).toEqual([RECENT])
  })
})

describe("pruneTimestamps", () => {
  test("deduplicates and drops timestamps outside the retention window", () => {
    expect(pruneTimestamps([RECENT, RECENT, OLD], NOW)).toEqual([RECENT])
  })
})

describe("githubCommentTimestamps", () => {
  test("returns cached timestamps without fetching when the cache is from today", async () => {
    const cache: GitHubCache = { fetchedOn: "2026-08-28", timestamps: [RECENT] }
    const kv = memoryKV({ "github.activity": cache })
    let fetches = 0
    const timestamps = await githubActivityTimestamps({
      user: "octocat",
      now: NOW,
      kv,
      fetchFn: () => {
        fetches++
        throw new Error("should not fetch")
      },
    })
    expect(timestamps).toEqual([RECENT])
    expect(fetches).toBe(0)
  })

  test("merges fetched comments into a stale cache and refreshes it", async () => {
    const kv = memoryKV({ "github.activity": { fetchedOn: "2026-08-20", timestamps: [MID] } })
    const fetchFn: FetchLike = async () => okResponse([event("IssueCommentEvent", "2026-08-27T09:30:00Z")])
    const timestamps = await githubActivityTimestamps({ user: "octocat", now: NOW, kv, fetchFn })
    expect(timestamps).toEqual([MID, RECENT])
    expect(kv.get("github.activity")).toEqual({ fetchedOn: "2026-08-28", timestamps: [MID, RECENT] })
  })

  test("stops paginating when a page is not full", async () => {
    const kv = memoryKV()
    let fetches = 0
    const fetchFn: FetchLike = async () => {
      fetches++
      return okResponse([event("IssueCommentEvent", "2026-08-27T09:30:00Z")])
    }
    const timestamps = await githubActivityTimestamps({ user: "octocat", now: NOW, kv, fetchFn })
    expect(timestamps).toEqual([RECENT])
    expect(fetches).toBe(1)
  })

  test("falls back to a stale cache when the fetch fails", async () => {
    const kv = memoryKV({ "github.activity": { fetchedOn: "2026-08-20", timestamps: [MID] } })
    const fetchFn: FetchLike = () => Promise.reject(new Error("offline"))
    const timestamps = await githubActivityTimestamps({ user: "octocat", now: NOW, kv, fetchFn })
    expect(timestamps).toEqual([MID])
  })

  test("returns empty when there is no cache and the fetch fails", async () => {
    const fetchFn: FetchLike = () => Promise.reject(new Error("offline"))
    const timestamps = await githubActivityTimestamps({ user: "octocat", now: NOW, kv: memoryKV(), fetchFn })
    expect(timestamps).toEqual([])
  })
})
