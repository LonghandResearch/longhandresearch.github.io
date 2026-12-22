# Working with AI agents

Claude, Codex and Antigravity all work on this repository. Whichever one the
owner is using can take any task, including research, design, code, review and
publishing. There are no assigned roles, turns or quotas.

## Keep it safe

1. **Do not edit inside the owner's site folder.** Auto publish watches
   `reports/` and `sitemap.xml` there and sends changes straight to `main`. Work
   in your own git worktree, started from a freshly fetched `origin/main`.
2. **Use your own branch:** `claude/<task>`, `codex/<task>` or
   `antigravity/<task>`. Leave other branches, worktrees and uncommitted work
   alone.
3. **Ask the owner before merging**, publishing, deleting something that cannot
   be recovered, or sending anything outside the repository. Never force-push
   `main`.
4. **No secrets or private material** in the repository. It is public.
5. **Do not make up figures, dates or sources.** Check them against the source
   before they go on the site, and say what you could not check.

## Keep it easy

- Do what the owner asks, end to end, without asking about routine choices.
- Commit only the files that belong to the task, open a pull request into
  `main`, and say what you checked and what you did not.
- Add or update your own row in `TASKS.md`, so the next agent knows what is in
  progress.
- A review by a second agent is optional. Do one when the owner asks, or suggest
  it for risky work.
- `README.md` explains the site and `QA.md` is a useful checklist for pages with
  figures.

Older audit records mention a temporary Codex takeover authorization. It ended on
24 October 2026, and its text is in the git history of this file.
