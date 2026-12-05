# Scripts

## `autopilot-loop.sh`

Drives an existing OpenCode session with repeated `continue @autopilot` turns.
Run it **outside** the session it is driving — a second terminal or tmux:

```sh
# Continue the most recent session
./scripts/autopilot-loop.sh

# Or pin the session id (recommended)
SESSION=ses_... ./scripts/autopilot-loop.sh

# Stop at any time
touch .autopilot-stop
# or Ctrl-C
```

Environment: `MAX` (default 100), `SLEEP` (default 2), `PROMPT`, `STOP_FILE`.
It passes `--auto`, so review the session permissions before running it
unattended. It cannot bypass host-only work: GPU window presentation, signed
installers and the Electron/Tauri benchmark still need a real host.

Do not run it from inside the session it is driving; that nests OpenCode runs.
