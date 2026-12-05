---
# Built by scripts/build-bean-shortcuts.mjs from skills/engineering/implement. Change the script, not this file.
name: uimp
description: Shortcut for bean:implement, then refresh the munch indexes. Use only when the user runs /bean:uimp followed by a GitHub issue number.
disable-model-invocation: true
---

The text after the command is a GitHub issue number, such as 42 or #42. Strip any leading #.

If no number was given, ask for it and stop.

Otherwise, follow the instructions below the line in full, exactly as if the user had typed `/bean:implement issue #<number>, when you are done refresh the munch indexes`.

---

Implement the work described by the user in the spec or tickets.

If the user passes a ticket reference, fetch it (and its spec, if any) from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Call the Skill tool with "tdd" where possible, at pre-agreed seams.

Run typechecking regularly, single test files regularly, and the full test suite once at the end.

Once done, commit your work to the current branch.

Then call the Skill tool with "code-review" to review the work. Commit any fixes on top.

---

When the implementation is finished, refresh the munch indexes. That step is part of this command, so don't skip it.
