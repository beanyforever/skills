---
name: anything
description: End-of-session check before clearing context. Use only when the user runs /bean:anything.
disable-model-invocation: true
---

# Anything else before clearing

The user is about to clear this session. Treat this as if they had asked: "anything else to do before I clear this session?"

Look back over the session and give a short answer covering:

- Work that was started but not finished.
- Changes that haven't been committed, pushed or saved yet.
- Follow-ups or loose ends the user would lose once the context is gone.

If there's nothing outstanding, say so in one line.

List what's left, but don't start doing any of it unless the user says to. Any text after the command is extra context; take it into account.
