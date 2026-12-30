# pstack Codex Adapter

Read this file once before running a pstack workflow in Codex. The pstack skills
remain the source for the engineering method; this adapter replaces the Cursor
host assumptions.

## Workflow calls

- Read a routed skill at `skills/<name>/SKILL.md`. Do not assume Cursor's slash
  menu or Custom Mode is available.
- Where a step calls `Task`, use Codex subagents if the current client enables
  them. Read the requested `agents/*.md` file and include its rules in the
  delegated prompt. Never pass `subagent_type`, `environment`, or another field
  unless the Codex surface accepts it.
- Where a step opens a `todolist`, use Codex's plan or progress control if
  available. Otherwise keep the playbook steps as a short checklist and update
  it after each phase.
- Replace `AskQuestion` with a direct question in plain language only when the
  user's choice is required to continue.
- Use `rg` for `Grep` and `Glob` when those named tools are unavailable.

## Models and parallel work

- Never use a Cursor model slug in Codex.
- Let subagents inherit the current Codex model unless the current client
  exposes a valid model override. A global Codex subagent default is not a
  per-role pstack model table.
- The Cursor three-vendor review panels cannot be reproduced when Codex exposes
  only the current provider or model. Use independent reviewers available in
  the current surface, or report that a cross-vendor judge was skipped.
- Use Codex worktrees only when the current task and client support them. A
  Cursor cloud agent's separate machine, status page, and APIs do not become a
  local worktree feature.

## Files and host-only features

- Ignore `~/.cursor/rules/pstack-models.mdc` and other Cursor settings. A
  requested Codex model setup belongs in `~/.codex/config.toml`; do not edit
  that file unless the user asked to change the setting.
- `setup-pstack` handles Codex's available subagent model and reasoning
  defaults. It does not recreate Cursor's per-role model matrix.
- Read package `agents/*.md` as prompt material. Their presence does not by
  itself register a custom Codex agent.
- Skip Cursor Automations, Bugbot, and Cursor-only UI steps unless the current
  Codex surface has a directly matching capability. Explain the skipped step
  once, then continue with the remaining playbook.
- Never claim that an MCP connection, external app action, or service-specific
  OAuth flow works until Codex has connected to it successfully.
