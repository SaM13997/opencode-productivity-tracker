import { describe, expect, test } from "bun:test"
import { attendanceDays } from "../src/attendance"

describe("attendanceDays", () => {
  test("uses rolling local calendar days ending today", () => {
    const now = new Date(2026, 7, 28, 15)
    const days = attendanceDays([new Date(2026, 7, 22, 9).getTime(), new Date(2026, 7, 28, 1).getTime()], now, 7)

    expect(days.map((day) => day.active)).toEqual([true, false, false, false, false, false, true])
    expect(days.map((day) => day.today)).toEqual([false, false, false, false, false, false, true])
  })

  test("counts multiple sessions on one day as one check-in", () => {
    const now = new Date(2026, 7, 28, 15)
    const days = attendanceDays(
      [new Date(2026, 7, 28, 1).getTime(), new Date(2026, 7, 28, 14).getTime()],
      now,
      30,
    )

    expect(days.filter((day) => day.active)).toEqual([{ active: true, today: true }])
  })
})
