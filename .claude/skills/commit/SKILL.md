---
name: commit
description: Commit the staged changes with a Conventional Commit message. Use only when the user runs /commit.
disable-model-invocation: true
---

Commit what is already staged. Do not stage anything yourself.

1. Run `git diff --staged`. If it is empty, stop and say "Nothing is staged".
2. If the diff contains secrets, `.env` files, debug output or temporary code, stop and list them.
3. Write one Conventional Commit message in English: `type(scope): summary`, imperative mood,
   summary under 72 characters. Types: feat, fix, refactor, test, docs, chore. Scope: `core` for
   `services/core`, none for repository-wide changes. Add a short body only if the "why" is not obvious.
4. Show the message, then run `git commit -m "<message>"`.
5. Never add `Co-Authored-By` or any other trailer. Never push.