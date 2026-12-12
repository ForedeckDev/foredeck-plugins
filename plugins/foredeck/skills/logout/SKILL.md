---
name: logout
description: Sign this agent out of Foredeck. Use when asked to log out, sign out or disconnect the Foredeck plugin. To move to another project, use /foredeck:login instead.
---

Sign this agent out of Foredeck:

1. Call logout_foredeck. It revokes this session's key and removes that project's login from this machine. Other sessions on that project, and the foredeck CLI, are signed out of it too; logins for other projects stay.
2. Tell the person what its result says: which project it signed out of, and whether the key was revoked. If it couldn't be, pass on the page it names to disconnect it. If it says the key comes from FOREDECK_SDK_KEY, pass that on: they unset it and restart Claude Code.
3. If they want another project rather than none, use /foredeck:login, which can switch without signing out first.

Never read, edit or delete the logins file yourself.
