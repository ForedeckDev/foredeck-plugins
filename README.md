# Foredeck plugins for Claude Code

The `foredeck` plugin connects Claude Code to [Foredeck](https://foredeck.ai). Say "pick up the next task on Foredeck", and your agent claims the top task in your queue and works on it, with Foredeck's tools for the work and for what your changes did in production.

Foredeck is invite-only for now, and the plugin does nothing without a Foredeck account. Request access at [foredeck.ai](https://foredeck.ai).

## Install

In Claude Code:

```
/plugin marketplace add ForedeckDev/foredeck-plugins
/plugin install foredeck@foredeck
```

Restart Claude Code, then run `/foredeck:login`, or say "pick up the next task on Foredeck".

To set Foredeck up on a repo, run `/foredeck:setup` in it: it opens one pull request, which becomes your first Change.

[The plugin's README](plugins/foredeck/README.md) has the rest: what the login can do, what the plugin runs and sends, and how to update.

## Choose when you upgrade

Claude Code doesn't update plugins from this marketplace by itself unless you turn auto-update on for it. To stay on a version until you decide to move, add the marketplace at a full commit SHA:

```
/plugin marketplace add ForedeckDev/foredeck-plugins#<full commit SHA>
```

It needs Claude Code 2.1.324 or later. Each release's commit is on the [releases page](https://github.com/ForedeckDev/foredeck-plugins/releases).

## About this repository

It holds released files only. The plugin is developed elsewhere, so pull requests here are declined. Issues are welcome.

Each release is approved by a second person at Foredeck before it reaches `main`, and release tags can't be moved or deleted.

To report a security problem, see [SECURITY.md](SECURITY.md). Licensed under [Apache-2.0](LICENSE). "Foredeck" and the Foredeck logo are trademarks of Foredeck, and the license doesn't grant rights to them.
