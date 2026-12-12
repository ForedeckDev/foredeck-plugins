---
name: monitors
description: Add, change or remove a Foredeck monitor or log-based metric by editing foredeck.yaml, planning the sync, and opening a pull request. Use when asked to create, edit, tune, move to code or delete a monitor, an alert or a log-based metric. Not for reading a monitor's state, muting one, or looking into an alert that fired.
---

Change Foredeck monitors through the repo's `foredeck.yaml`: edit the file, plan the sync, open a pull request. A person merges it, and the sync in CI applies it.

## Rules

- **Never change a monitor in Foredeck directly.** Don't call create_monitor, update_monitor, delete_monitor or mute_monitor, and don't run `foredeck sync` without `--dry-run`. That holds when the key would allow it.
- **Follow this repo's own rules** for branches, commits and pull requests. Never merge the pull request yourself.
- **Never ask for, print or read a key.** The tools use the one this agent is connected with. If they say you aren't connected, call login_foredeck.
- **Channel secrets stay out of the file.** It names notification channels, and can't create them. If the channel doesn't exist yet, ask the person to add it in Foredeck.
- **Removing a monitor, turning one off, raising a threshold or dropping a channel can hide a real problem.** Do it only when the person asked for that, and say so in the pull request.

## Steps

1. **Find the file.** Look for `foredeck.yaml` (or `foredeck.json`), usually one per service. If the repo has none, say that setting up config as code is a separate step (`/foredeck:setup` does it, with the workflow that syncs the file), and ask whether to start one. Check that a workflow runs `foredeck sync` after a merge. If none does, say that merging alone won't change anything. If it pins a `foredeck` version below 0.42.0, that version ignores monitors without a word, and the merge would do nothing: raise the pin in the same pull request, to a version `npm view foredeck versions` lists, or stop if there isn't one yet.
2. **See what's there.** Call list_monitors. For the monitor you're changing:
   - `managed_by: config` and in this file: edit its entry.
   - `managed_by: config` and from another file (`config_source` says which): change it there, not here.
   - `managed_by: ui`, so made in the app: call export_monitor_yaml with the file's `service:` and `env:`, paste the entry in, and add `managed: true`, which lets the sync take it over. Plan that on its own first: it must be an `adopt` with no changes. A monitor whose adopt would also change it is refused, so adopt it in one pull request and change it in the next. If it has `source: metric` and no `aggregation` in list_monitors, the plan can't show one change: the sync makes it `sum`. Set `aggregation: max` in the entry for a gauge or a timing (list_metrics gives the type), and expect a conflict that a person settles with `foredeck sync --adopt-with-changes`.
   - `drift: true`: someone changed it in the app since the last sync. Show the person both versions and ask which one wins, then make the file say that (export_monitor_yaml prints the app's). Either way the sync calls it a conflict until a person runs `foredeck sync --force-local` once, after the merge. Tell them it overwrites everything in the file that drifted or that another file owns, Flags included, so they should read the plan first. Keep the entry's own name: one synced for another environment exports as `name (env)`.
3. **Edit the file.** An entry looks like this:
   ```yaml
   monitors:
     - name: payment failures
       source: metric             # service, trace, log, metric or rum
       metric: checkout.payment_failed
       condition: { op: above, warn: 5, critical: 20 }
       window: 5m                 # how far back each check looks
       for_evaluations: 2         # breaches in a row before it fires
       notify: { warn: [team-slack], critical: [team-slack, pagerduty] }   # channel names
   ```
   Its service and environment are the file's own. Set `service:` or `env:` on a monitor to change one, or to `null` for no filter. To rename a monitor, add `renamed_from: <old name>`, which keeps its history. Log-based metrics go under `log_metrics:`. Pick thresholds from real data (query_metrics, query_service_metrics), not a guess. More fields: `every`, `renotify`, `group_by`, `filters`, `aggregation`, `rollback_flag`, `enabled`, `tags`. `foredeck validate` refuses a wrong one and says why.
4. **Plan it.** Run `foredeck validate --file <path>`, then call plan_config_sync with the file's absolute path, once for each environment the edit touches. (`foredeck sync --dry-run --file <path>` is the same plan, if `FOREDECK_API_KEY` is set.) Check that:
   - the plan lists only the changes you meant. Something unrelated that's pending was already there: leave it, and name it in the pull request, because the same sync will apply it.
   - nothing is `conflict` or `error`. Each one says why.
   - for a monitor you took out, plan with `prune: true`, and it's a `delete`. A sync leaves it running unless the workflow runs `foredeck sync --prune`, so if it doesn't, tell the person to delete it in Foredeck. A sync never deletes a log-based metric.
   - SLOs and `production_envs` aren't in the plan, and the sync applies them too.
   - if the tool says the CLI is missing or too old, give the person the command it names, and stop.
5. **Open a pull request** on a new branch. In it, say what will alert differently and why, and paste the plan's actions that aren't `noop`.
6. **Report** the link, what the plan shows, and that nothing changes in Foredeck until a person merges it and the sync runs.
