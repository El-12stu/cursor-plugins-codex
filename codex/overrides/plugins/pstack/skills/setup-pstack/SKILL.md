---
name: setup-pstack
description: Configure Codex's default model and reasoning effort for pstack subagents when asked.
---

# Setup pstack for Codex

Codex does not use pstack's Cursor model matrix. By default, subagents inherit
the current Codex model and reasoning effort.

When the user asks to configure subagents:

1. Read the active Codex model and the available subagent model and reasoning
   choices from the current client or its official configuration.
2. Offer the current inherited setting as the default. Do not invent model IDs
   or reasoning levels.
3. Explain that Codex exposes a default subagent model and reasoning effort,
   not separate pstack settings for each playbook role.
4. If the user chooses an override, show the exact `[agents]` settings and
   destination in `~/.codex/config.toml` before writing. Preserve unrelated
   settings.
5. Verify the resulting values and say that they apply to future subagent
   runs.

Use the setting controls exposed by the current Codex client. When the client
does not edit the file directly, update `~/.codex/config.toml` with the chosen
values, preserve existing settings, and verify the stored configuration.
