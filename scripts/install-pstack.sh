#!/bin/sh
set -eu

root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
label=io.github.el-12stu.pstack-codex-update
domain="gui/$(id -u)"
state="$HOME/Library/Application Support/pstack-codex"
plist="$HOME/Library/LaunchAgents/$label.plist"
marketplace=cursor-plugins-codex

case "${1:-}" in
  --stop-follow)
    [ "$(uname -s)" = Darwin ] || exit 1
    launchctl bootout "$domain/$label" 2>/dev/null || true
    rm -f "$plist"
    exit
    ;;
  --follow)
    [ "$(uname -s)" = Darwin ] || {
      printf '%s\n' 'For other platforms, schedule scripts/update-pstack-install.mjs with your OS scheduler.' >&2
      exit 1
    }
    launchctl print "$domain" >/dev/null
    ;;
  '') ;;
  *) printf '%s\n' 'Usage: scripts/install-pstack.sh [--follow | --stop-follow]' >&2; exit 2 ;;
esac

node=$(command -v node)
codex=$(command -v codex)
if [ "${1:-}" = --follow ]; then
  "$codex" plugin marketplace add El-12stu/cursor-plugins-codex \
    --sparse .agents/plugins --sparse codex/plugins
else
  "$node" "$root/scripts/generate-codex-marketplace.mjs" --check
  "$codex" plugin marketplace add "$root/codex"
fi
"$codex" plugin add "pstack@$marketplace"

if [ "${1:-}" = --follow ]; then
  mkdir -p "$state" "$(dirname "$plist")"
  install -m 644 "$root/scripts/update-pstack-install.mjs" "$state/update-pstack-install.mjs"
  "$node" - "$label" "$node" "$codex" "$state" <<'JS' > "$state/job.json"
const [label, node, codex, dir] = process.argv.slice(2);
console.log(JSON.stringify({
  Label: label,
  ProgramArguments: [node, `${dir}/update-pstack-install.mjs`, codex],
  RunAtLoad: true,
  StartInterval: 300,
  EnvironmentVariables: {
    PATH: "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin",
    ...(process.env.CODEX_HOME ? { CODEX_HOME: process.env.CODEX_HOME } : {}),
  },
  StandardOutPath: `${dir}/updates.log`,
  StandardErrorPath: `${dir}/errors.log`,
}));
JS
  plutil -convert xml1 -o "$state/job.plist" "$state/job.json"
  plutil -lint "$state/job.plist"
  launchctl bootout "$domain/$label" 2>/dev/null || true
  install -m 644 "$state/job.plist" "$plist"
  launchctl bootstrap "$domain" "$plist"
fi
