---
name: login
description: Connect this agent to Foredeck by signing in through the browser, see which org and project it's on, or switch it to another project. Use when asked to log in or connect to Foredeck, which project or account the plugin is on, to switch project, or when a Foredeck tool says it isn't connected.
---

Connect this agent to Foredeck:

1. Call login_foredeck. If they named a project, pass it as project (`<org-slug>/<project-slug>`). If it says you're already connected, tell the person which org and project, and why (from FOREDECK_PROJECT, the repo's foredeck.yaml, or the machine's default), from its result. If they asked to switch without naming a project, call it with switch: true. Otherwise ask whether they want to switch, and stop unless they say yes.
2. If it returned a link and a code, show them exactly as given, and ask the person to open the link, sign in, type the code and check the details. If it names a project, the page preselects it. Otherwise tell them the login reads one project: under **Project**, where projects are grouped by organization, they choose the one the repo you're working in reports to (or, when switching, the one they asked for), and not just the one already selected. Name the repo. Then they approve. Wait for them to say they're done.
3. Call login_foredeck again. It finishes the login and saves it on this machine, next to the logins for other projects. Tell the person which project it connected to, from its result, and if it isn't the one they wanted, start again with that project. If it's still waiting, tell them so. If it says the code expired or was refused, say so, and call it again for a new code only if they want to retry.

If a tool says this repo's pin isn't trusted yet, ask the person whether the repo it names should use that project. Call trust_project only if they say yes.

To only check which project this agent is on, call foredeck_login_status. To sign out, use /foredeck:logout.

Never ask the person to paste a key or a code into this chat. The key doesn't come back from the tool, and you have no reason to read the file it's saved in.
