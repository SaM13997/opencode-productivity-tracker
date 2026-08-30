export type AttendanceDay = {
  active: boolean
  today: boolean
}

export function attendanceDays(timestamps: readonly number[], now: Date, length: number): AttendanceDay[] {
  const active = new Set(timestamps.map((timestamp) => dayKey(new Date(timestamp))))
  return Array.from({ length }, (_, index) => {
    const offset = length - index - 1
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset)
    return {
      active: active.has(dayKey(date)),
      today: offset === 0,
    }
  })
}

export function dayKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}
