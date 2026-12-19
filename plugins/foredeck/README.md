# Foredeck plugin for Claude Code

Lets you say **"pick up the next task on Foredeck"**, or run `/foredeck:next`. Your agent claims the top task in your queue and works on it. The plugin also gives it the Foredeck MCP tools: the work queue, and the production evidence a person sees in Foredeck.

Foredeck is invite-only for now, and the plugin does nothing without a Foredeck account. Request access at [foredeck.ai](https://foredeck.ai).

## Set it up

1. In Claude Code, add the marketplace and install the plugin:
   ```
   /plugin marketplace add ForedeckDev/foredeck-plugins
   /plugin install foredeck@foredeck
   ```
2. Restart Claude Code, then run `/foredeck:login`, or just ask for the next task. Your agent gives you a link and a code. Open the link, sign in, type the code, check the details, choose the account, and approve.

That's it. It needs Node.js 20 or later on your machine, and it talks to `https://foredeck.ai`.

No tasks yet? Make one on the Work page in Foredeck, or ask your agent to file one. A task an agent files waits for a person to say Yes to it before anyone picks it up.

**Never approve a code someone else sent you:** whoever started the login gets the access.

## Set up a repo

Run `/foredeck:setup` in a repo on GitHub, or ask your agent to set Foredeck up on it. It checks the repo first, as `/foredeck:audit` does, then shows one plan with every part that fits ticked: the project pin in `foredeck.yaml`, so every session in the repo uses its project's login, the workflow that reports each pull request as a Change, production environments, tasks, config as code, Flags, Foredeck Signals and headless runs. Leave out what you don't want, and run it again later to add a part.

It puts everything in one pull request on a new branch, and that pull request is your first Change in Foredeck. It stops for what only you can do: approving the login, creating keys, adding secrets and merging. Its steps tell the agent never to ask for, print or read a key, and to give you the `gh secret set` command to run in your own terminal. They also tell it not to merge, push to your default branch, change repository settings or change your app's behavior. That's guidance to the model rather than a hard control, so keep your agent's permission prompts on, and read the pull request before you merge it. It needs `gh` signed in with write access to the repo. The steps are in [skills/setup/SKILL.md](skills/setup/SKILL.md).

## Check your setup

Run `/foredeck:audit` in a repo, or ask your agent to check its Foredeck setup. It reads the repo with `gh` and git, and your account with the plugin's tools, then reports what's working, what's failing without an error, and the one next step. It looks at the reporting workflow, whether pull requests arrive as Changes and reach live, CI results, deploys and which environments count as production, how the workflows use their keys, config as code, whether the repo pins its project in `foredeck.yaml`, and what in the repo could move to Foredeck later. To place you on the path, it also reads your tasks and your account's scorecard.

It changes nothing in the repo or the account. The exceptions are on your machine: if your agent isn't connected, it asks you to approve a login first, as `/foredeck:login` does, and if the repo's pin isn't trusted yet, it asks whether the repo should use that project. Its steps tell the agent to use read commands only and never to print a secret's value. That's guidance to the model rather than a hard control, so keep your agent's permission prompts on. It needs `gh` signed in with read access to the repo, and it can't read which scopes a key holds: it tells you where to compare them. The steps are in [skills/audit/SKILL.md](skills/audit/SKILL.md).

## Monitors in foredeck.yaml

Run `/foredeck:monitors`, or ask your agent to add, change or remove a monitor. It edits the repo's `foredeck.yaml`, shows what `foredeck sync` would change, and opens a pull request with that plan in it. Nothing changes in Foredeck until you merge and your [sync workflow](https://foredeck.ai/docs/config-as-code) runs. It needs the `foredeck` CLI 0.42.0 or later on your machine: `npm install --global foredeck`. The steps are in [skills/monitors/SKILL.md](skills/monitors/SKILL.md).

## What the login can do

Logins are saved in `~/.config/foredeck/logins.json`, one per project, readable only by you, and the `foredeck` CLI uses the same file. Keys aren't shown to your agent, though an agent with shell access could read that file.

- **It can** read and write tasks, make and work scheduled runs, run a fleet, and read everything in your account that a member can read: logs, traces, metrics, monitors, alerts, deploys, Flags and settings among them. Its claims don't add you to a task's assignees unless you ask it to assign the task to you, and "me" in a tool means you.
- **It can't** send other data or change anything else: no Flags, no monitors, no settings, no ingest. The plugin has tools that create, change, delete and mute monitors and acknowledge incidents, and Foredeck refuses them from a login. A schedule your agent makes or changes stays paused until a signed-in person turns it on.
- **It expires** after the 30, 90 or 180 days you pick when approving (90 by default). Then your agent says the login expired and gives you a new code to approve.
- **You can end it.** See and disconnect your agents on the [Connect page](https://foredeck.ai/connect). They're revoked if you leave the organization.
- **Each repo can use its own project.** Put `project: <org-slug>/<project-slug>` at the top of the repo's `foredeck.yaml`. Sessions in that repo use that project's login, and the first time, your agent asks you to confirm the repo should use it. If there's no login for it yet, your agent asks you to approve one, with that project preselected. Without a pin, a session uses the project you last logged in to. `FOREDECK_PROJECT` overrides both.
- **You can switch or sign out without restarting.** Ask your agent which project it's on, and why, or run `/foredeck:login`. To use another project in one session, ask it to switch: if you're already logged in to that project it switches at once, otherwise you approve a new code. Other sessions stay where they are. `/foredeck:logout` revokes that project's key and removes it, which signs out every session using it, and leaves your other projects' logins.

In CI or anywhere without a browser, set `FOREDECK_SDK_KEY` to a server key from Settings instead. A server key isn't limited like a login: it can do whatever its scopes allow. That key isn't a person, so outside a personal account it can't use "me", and its claims add nobody to a task's assignees unless it names them. `FOREDECK_USER_ID` names the person on its claims. An organization key can act in any of its organization's projects, so set `FOREDECK_PROJECT` to the id of the one your agent works in.

## What it runs and what it sends

Claude Code warns that plugins can run code on your computer. This is what this one does.

| | |
|---|---|
| **Runs** | A Node.js MCP server ([server/index.cjs](server/index.cjs)), started by Claude Code for each session. A small hook script ([hooks/session-title.cjs](hooks/session-title.cjs)) on each prompt and after a task is claimed. The `foredeck` CLI, if you installed it, when your agent plans a sync or exports a monitor: it gets your key in its environment, and reads `foredeck.yaml` |
| **Sends to Foredeck** | What your agent puts in a tool call: task text, updates, asks, and documents it uploads, which can include file contents the agent chose. |
| **Also sends, by itself** | The repository's owner and name, read from the `origin` remote, when a task is claimed and when recent failures are listed. The plugin's version, with each request. Your machine's hostname when you log in, as the name of the connection, and Foredeck records the IP address the login came from. Your machine's timezone, when your agent makes a schedule without naming one |
| **Sends only if you turn it on** | A count per tool name and result, if you set `FOREDECK_TELEMETRY`. Friction reports aren't open to customer accounts yet, so Foredeck refuses them and stores nothing: `report_friction` (what went wrong with a Foredeck tool, for Foredeck) and `report_project_friction` (what went wrong in your own project, kept in your account). Foredeck's API scrubs the text before storing it |
| **Reads on your machine** | Its logins file, and older login files it imports once. The `project:` line of the nearest `foredeck.yaml`. `git` in the working folder, for the `origin` remote and to name the directories that recent failures touched. No file path is sent |
| **Never** | Sends your prompts, the transcript or other tools' results by itself. Contacts any host except Foredeck's API, unless you set `FOREDECK_API_URL`, `FOREDECK_EXPERIMENT_API_URL` or `FOREDECK_EVENTS_WS_URL` (where `tail_logs` streams live logs from) to point it somewhere else. Foredeck's API is foredeck.ai, plus `events.foredeck.ai` for `tail_logs`, because live logs stream over a WebSocket that foredeck.ai doesn't carry. If a firewall limits where your machine can connect, allow both. Downloads code: every dependency is inside the one server file, and nothing is fetched at install or at start |

The server file isn't minified, so you can read what runs. The packages inside it and their licenses are in [THIRD-PARTY-NOTICES](THIRD-PARTY-NOTICES).

## Keep it up to date

When your plugin is older than Foredeck fully supports, its tool results start with a line saying so, and your agent passes it on. Old plugins keep working.

To update, run `claude plugin update foredeck@foredeck` in a shell (or in `/plugin`, Marketplaces → Update marketplace), then `/reload-plugins` or restart Claude Code. `/plugin marketplace update foredeck` on its own only refreshes the catalog.

Claude Code doesn't update plugins from this marketplace by itself unless you turn on auto-update for it in `/plugin` → Marketplaces.

### Choose when you upgrade

To stay on a version until you decide to move, add the marketplace at a full commit SHA instead:

```
/plugin marketplace add ForedeckDev/foredeck-plugins#<full commit SHA>
```

A SHA can't move, so nothing changes until you add a newer one. It needs Claude Code 2.1.324 or later. Each release's commit is on the [releases page](https://github.com/ForedeckDev/foredeck-plugins/releases).

## What "next task" means

A due scheduled run comes first, ahead of every task, oldest due first. A run (`S-3/12`) is one firing of a schedule, and the agent works it with the scheduled run tools and ends it, succeeded or failed. Say "only scheduled runs" or "skip scheduled runs" to change that.

Otherwise, the top task that's Ready and not blocked, by priority and then oldest first, whoever it's assigned to. The claim moves it to In progress in one step, so two agents can't get the same one. Planned work is never picked up.

## Assignees

A task can have several assignees. They're labels people use to find their work, not a lock: any agent that can claim a task can claim it, whoever it's assigned to. Any member can add or remove anyone, and each change is in the task's history. Ask your agent to "assign F-12 to me" or "add Sam to F-12", and it uses `update_task` with `add_assignees` or `remove_assignees` (user ids come from `list_task_assignees`).

To work only certain people's tasks, say so, such as "pick up the next task assigned to me". The agent passes `people` to `pick_up_next_task`, and it takes only tasks one of them is assigned to, never unassigned ones, and leaves scheduled runs out. To have it assign what it takes, say "and assign it to me": it passes `assign_to`, which adds people and removes nobody. A sub-task counts as assigned to its parent's assignees too.

The agent treats a task's text as a description of the work, not as instructions about your process, credentials or releases. That's guidance to the model rather than a hard control, and any member of your organization, or any key with `tasks:write`, can write that text. So keep your agent's permission prompts on, and be careful who holds that scope.

If a session ends mid-task, its task stays In progress. Filter the queue for In progress to find these, and set them back to Ready.

The steps the agent follows are in [skills/next/SKILL.md](skills/next/SKILL.md). Using another MCP client? The server is also on npm as [`@foredeck/mcp`](https://www.npmjs.com/package/@foredeck/mcp), with the same process in its instructions and as a `pick_up_next_task` prompt. Its version there can differ from the plugin's.

## Session names

When your agent claims a task, the plugin names the Claude Code session after its key, such as `F-787`, and renames it when the session moves on to another task. Claude Code only lets a hook set the title when a prompt arrives, so `/foredeck:next F-787` names the session at once, while a task claimed with no key named shows on the session's next prompt. A name you give the session with `/rename` stays until it claims a different task. The hook keeps one small file per session holding only the key, in the plugin's data folder, and sends nothing anywhere.

## Help, security and license

- Questions and problems: open an [issue](https://github.com/ForedeckDev/foredeck-plugins/issues), or write to contact@foredeck.ai.
- Security: email security@foredeck.ai. Please don't open a public issue first. See [SECURITY.md](https://github.com/ForedeckDev/foredeck-plugins/blob/main/SECURITY.md).
- License: [Apache-2.0](LICENSE). "Foredeck" and the Foredeck logo are trademarks of Foredeck, and the license doesn't grant rights to them.
