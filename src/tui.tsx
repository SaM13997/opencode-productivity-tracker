/** @jsxImportSource @opentui/solid */
import type { TuiPlugin, TuiPluginApi, TuiPluginModule } from "@opencode-ai/plugin/tui"
import { attendanceDays, type AttendanceDay } from "./attendance"
import { githubActivityTimestamps } from "./github"

function ActivityStrip(props: {
  api: TuiPluginApi
  days: AttendanceDay[]
  spaced?: boolean
}) {
  return (
    <text>
      {props.days.map((day, index) => (
        <span
          style={{
            fg: day.today
              ? props.api.theme.current.primary
              : day.active
                ? props.api.theme.current.success
                : props.api.theme.current.textMuted,
          }}
        >
          {day.active ? "■" : "·"}
          {props.spaced && index < props.days.length - 1 ? " " : ""}
        </span>
      ))}
    </text>
  )
}

function ActivityRow(props: {
  api: TuiPluginApi
  label: string
  timestamps: number[]
  now: Date
}) {
  const week = attendanceDays(props.timestamps, props.now, 7)
  const month = attendanceDays(props.timestamps, props.now, 30)
  const weekCount = week.filter((day) => day.active).length
  const monthCount = month.filter((day) => day.active).length

  return (
    <box flexDirection="row" height={1} flexShrink={0}>
      <box width={13} flexShrink={0}>
        <text fg={props.api.theme.current.text}>{props.label}</text>
      </box>
      <box width={20} flexDirection="row" flexShrink={0}>
        <ActivityStrip api={props.api} days={week} spaced />
        <text fg={props.api.theme.current.textMuted}> {weekCount}/7</text>
      </box>
      <box flexDirection="row">
        <ActivityStrip api={props.api} days={month} />
        <text fg={props.api.theme.current.textMuted}> {monthCount}/30</text>
      </box>
    </box>
  )
}

const tui: TuiPlugin = async (api, options) => {
  const now = new Date()
  const githubUser =
    typeof options?.githubUser === "string" && options.githubUser.trim().length > 0
      ? options.githubUser.trim()
      : undefined
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29).getTime()
  const [sessions, projectID, github] = await Promise.all([
    api.client.experimental.session
      .list({ start, roots: true, limit: 1000, archived: true })
      .then((result) => result.data ?? [])
      .catch(() => []),
    api.client.project
      .current()
      .then((result) => result.data?.id)
      .catch(() => undefined),
    githubUser
      ? githubActivityTimestamps({ user: githubUser, now, kv: api.kv }).catch(() => [] as number[])
      : Promise.resolve([] as number[]),
  ])
  const overall = sessions.map((session) => session.time.created)
  const project = sessions
    .filter((session) => session.projectID === projectID)
    .map((session) => session.time.created)

  api.slots.register({
    order: 50,
    slots: {
      home_bottom() {
        return (
          <box width="100%" maxWidth={75} paddingTop={2} flexShrink={0}>
            <box flexDirection="row" height={1} flexShrink={0}>
              <box width={13} flexShrink={0}>
                <text fg={api.theme.current.textMuted}>Check-ins</text>
              </box>
              <box width={20} flexShrink={0}>
                <text fg={api.theme.current.textMuted}>Last 7 days</text>
              </box>
              <text fg={api.theme.current.textMuted}>Last 30 days</text>
            </box>
            <ActivityRow api={api} label="OpenCode" timestamps={overall} now={now} />
            <ActivityRow api={api} label="This project" timestamps={project} now={now} />
            {githubUser ? <ActivityRow api={api} label="GitHub" timestamps={github} now={now} /> : null}
          </box>
        )
      },
    },
  })
}

export default {
  id: "opencode.productivity-tracker",
  tui,
} satisfies TuiPluginModule & { id: string }
