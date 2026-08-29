# OpenCode Productivity Tracker

A TUI plugin that adds GitHub-style activity calendars to the OpenCode home screen.

It displays two rolling attendance views:

- **OpenCode**: days when any root chat was started.
- **This project**: days when a root chat was started in the current OpenCode project or repository.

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

## Development

```sh
npm test
npm run typecheck
```

## How it works

The plugin registers the `home_bottom` TUI slot. At startup it reads root sessions created during the rolling 30-day window, groups them by local calendar day, and separates overall activity from activity in the current project.

## License

MIT
