---
name: login
description: Connect this agent to Foredeck by signing in through the browser. Use when asked to log in or connect to Foredeck, or when a Foredeck tool says it isn't connected.
---

Connect this agent to Foredeck:

1. Call login_foredeck. If it says you're already connected, tell the person and stop.
2. Otherwise show the person the link and the code it returned, exactly as given, and ask them to open the link, sign in, type the code, check the details, and approve. Then wait for them to say they're done.
3. Call login_foredeck again. It finishes the login and saves the key on this machine. If it's still waiting, tell them so. If it says the code expired or was refused, say so, and call it again for a new code only if they want to retry.

Never ask the person to paste a key or a code into this chat. The key doesn't come back from the tool, and you have no reason to read the file it's saved in.
