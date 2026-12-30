# Codex Host Adapter

These packages were authored for Cursor. Use only capabilities exposed by the
current Codex client, and treat this file as a translation guide rather than a
claim of feature parity.

| Cursor concept | Codex handling |
| --- | --- |
| Invoke another `/skill` | Select the matching packaged skill, or read `skills/<name>/SKILL.md` from this package. |
| `Task` or `subagent_type` | Use Codex subagents when enabled. Put any referenced `agents/*.md` instructions into the delegated brief; do not pass unsupported Cursor agent types. |
| `AskQuestion` | Ask the user directly in plain language when a choice blocks progress. |
| `todolist` | Use the Codex plan or progress control available in the current surface. If none is available, maintain a short checklist in the reply. |
| `Grep` or `Glob` | Use `rg` or the closest available repository search tool. |
| Cursor rules in `.mdc` files | Read them as reference only when a skill points to them. Codex does not apply a Cursor rule file automatically. |
| Cursor hooks | Do not run Cursor hook configuration. Codex hooks need a separately reviewed Codex event mapping and executable setup. |
| Cursor Automations, Bugbot, Canvas, or cloud agents | Use a Codex capability only when the current client exposes one with matching behavior. Otherwise skip the step and state the limitation. |
| Cursor model slugs | Never send a Cursor model slug to Codex. Use the selected Codex model and available reasoning settings. |
| `~/.cursor` configuration | Do not read or edit it for Codex setup. Codex settings belong in `~/.codex/config.toml`; project guidance belongs in `AGENTS.md`. |

For an MCP-backed skill, inspect the actual tools Codex exposes. Map the user’s
goal to those schemas, and never invent a tool name or parameter. If the server
is absent, unavailable, or unauthenticated, explain which step depends on it;
continue the independent parts of the task when possible.

MCP packages include no user secrets. API-key environment variables are
represented by their variable names, Cursor-specific OAuth client settings are
not copied, and endpoint URLs containing environment substitutions are called
out for manual review. Complete and test authentication in Codex before relying
on a connected service. A marketplace listing alone does not prove that a
service's account or authorization flow works in Codex.
