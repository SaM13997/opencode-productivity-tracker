# OpenCode Productivity Tracker

A TUI plugin that adds GitHub-style activity calendars to the OpenCode home screen.

It displays up to three rolling attendance views:

- **OpenCode**: days when any root chat was started.
- **This project**: days when a root chat was started in the current OpenCode project or repository.
- **GitHub** (optional): days when you pushed code or left a comment on GitHub — commits are the primary signal; issue comments, PR reviews, commit comments, and discussions also count. GitHub is shared across every machine you use, so this row reflects activity from all your setups, including a VPS.

Each view includes the last 7 days and the last 30 days. Multiple chats on one day count as one check-in. The tracker uses existing local session history and does not create a separate database.

## Requirements

- OpenCode 1.18.25 or newer
- Bun or Node.js for local development

## Local installation

Install this repository's dependencies:

```sh
npm install
```

Add the plugin's absolute path to the `plugin` array in `~/.config/opencode/tui.json`:

```json
{
  "$schema": "https://opencode.ai/tui.json",
  "plugin": ["/absolute/path/to/opencode-productivity-tracker/src/tui.tsx"]
}
```

Quit and restart OpenCode. TUI configuration is loaded only during startup.

## GitHub tracking

To enable the GitHub row, pass your username through plugin options (the tuple form in `tui.json`):

```json
{
  "$schema": "https://opencode.ai/tui.json",
  "plugin": [["/absolute/path/to/opencode-productivity-tracker/src/tui.tsx", { "githubUser": "your-username" }]]
}
```

No token is required: the plugin reads your public event history from the GitHub API (pushes and comments). It fetches at most once per day and caches the result in the TUI's key-value store, so startup stays fast and rate limits are a non-issue. If a fetch fails (offline, rate limited), the calendar falls back to the cached timestamps. Note that private-repo activity is invisible without a token, and days are grouped by the local timezone of the machine rendering the calendar.

## Development

```sh
npm test
npm run typecheck
```

## How it works

The plugin registers the `home_bottom` TUI slot. At startup it reads root sessions created during the rolling 30-day window, groups them by local calendar day, and separates overall activity from activity in the current project. When `githubUser` is configured it also merges your public GitHub comment activity into the same calendar, refreshed once per day.

## License

MIT
