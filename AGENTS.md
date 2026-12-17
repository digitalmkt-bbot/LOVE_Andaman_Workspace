# AGENTS.md — handoff for OpenCode (and any non-Claude agent)

> **`CLAUDE.md` is the source of truth for this repo.** `opencode.json` loads it next to this file
> (`"instructions": ["CLAUDE.md"]`), so read both. This file only adds what Claude Code gets from
> outside the repo: the owner's standing rules (Claude's per-user memory), the workspace layout on
> this machine, branches, and which Claude-only automation does not run under OpenCode.
> Snapshot: 2026-12-04. If this file and `CLAUDE.md` disagree, `CLAUDE.md` wins.

## 1. Standing rules from the owner (follow these every session)

1. **Never touch `main` unless asked in that same message.** No merge, no push, no PR auto-merge.
   `git push origin main` is a production release (Railway auto-deploys it, staff see it in minutes).
   Work on a local feature branch, run the checks, then report and *ask* whether to push / open a PR /
   merge. An earlier "merge it" was for that one PR, not a standing yes.
2. **Bump the cache-bust in the same commit.** Every `<script src="js/…?v=xxxxxxxx">` / css link in
   `allotment_v2/allotment_v2.html` has a hardcoded hash; files are served `immutable` for a year.
   Set `?v=` to the first 8 hex chars of the file's md5 (`md5sum <file> | cut -c1-8`). Without it the
   deploy succeeds and staff keep running the old code. (Vue's `js/vue/booking-vue.js` is stamped by
   the build — no manual `?v=`.)
3. **Vue migration work stays on the Vue booking page.** In Vue-migration sessions don't propose or
   make operation-backend changes; if a server gap blocks a Vue screen, name it and stop.
4. **`vue-integrate` may be merged into without asking** (finished, tested Vue steps: typecheck +
   vitest + side-by-side Playwright + unit). `main` still needs an explicit ask.
5. **Server first, display client.** Business rules go to operation-backend, not the browser. Agent
   portal error text: prefer the server's `message_en` (`message` is Thai).
6. Commits / PR bodies: conventional prefix + a `§tag` naming the change, e.g.
   `fix(pfm): … (§pfmPrioSplit)`. Put the same `§tag` in a code comment next to the change so it
   can be grepped. Look at `git log --oneline -20` for the house style.

## 2. Workspace layout on this machine

| Path | What | Branch |
|---|---|---|
| `D:/projects/LOVE_Andaman_Workspace` | main checkout of this repo (GitHub `digitalmkt-bbot/LOVE_Andaman_Workspace`) | usually parked on `lk-inbox` — **don't build `main` work there** |
| `D:/projects/LOVE_Andaman_Workspace/.claude/worktrees/*` | git worktrees Claude Code made, one per task (`claude/<slug>`, `feat/vue-p7*`, …) | each its own branch; leave other sessions' worktrees alone |
| `D:/projects/LOVE_Andaman_Vue` | separate worktree for Vue work | `vue-dev` (tracks `origin/vue-integrate`) |
| `D:/projects/operation-backend` | the backend (GitHub `TheTaTha5/operation_backend`), TypeScript, own `CLAUDE.md` | `main` = production (Railway auto-deploys too) |
| `D:/projects/ob-*`, `D:/projects/fe-*` | extra backend/frontend worktrees for single tasks | per task |

Start new work in a fresh worktree off an up-to-date `origin/main`:

```sh
git fetch origin
git worktree add ../<task-dir> -b <type>/<slug> origin/main
```

### Branches that matter

- `main` — production staff frontend (this file describes it).
- `vue-integrate` — long-lived Booking v2 → Vue migration branch (see `CLAUDE.md` §7).
- `lk-inbox` — the **old monolith** (`server.js`, its own DB, served at `rsvn.loveandaman.com`). Its own
  `CLAUDE.md`; none of `main`'s rules apply to it and vice versa.
- `integration/operation-backend`, `parity/sync-lk-inbox` — refactor/sync branches; see the skill below.
- `claude/*`, `feat/*`, `fix/*`, `agent/LAM-*` — task branches, merged by PR.

### Live services

- Staff frontend: `ops.loveandaman.com` (also `loveandamanworkspace-pano-frontend-production.up.railway.app`).
- Agent self-booking page: `agent.loveandaman.com` (folder `agent/`, same `static-server.js`, env `AGENT_HOSTS`).
- Backend: `operationbackend-production.up.railway.app`.

## 3. Claude-only automation that does NOT run under OpenCode

- **`.claude/settings.json` PreToolUse hook** (`tools/db-freeze.mjs claude-hook`): the lk-inbox DB
  freeze. It expired 2026-10-15, so nothing is lost — but do still put schema changes only in
  operation-backend's `migrations/`, never in `db/` here.
- **`.githooks/pre-push`** is plain git and still applies: `git config core.hooksPath .githooks`.
- **Skill `sync-lk-inbox`** (`.claude/skills/sync-lk-inbox/SKILL.md`): the procedure for pulling
  `origin/lk-inbox` into the refactor branch without losing upstream fixes to moved functions. OpenCode
  can load `.claude/skills/*` as skills; if yours doesn't, read that file before any lk-inbox sync.
- Claude's per-user memory (`~/.claude/projects/…/memory/`) is not visible to you — §1 above is its
  durable content. Add new standing rules from the owner to §1 here.

## 4. Before you say "done"

```sh
node --check <each touched .js>
node --test test/unit/                 # ops-* adapter unit tests
npm run typecheck:vue && npm run test:vue   # if vue/ changed
```

Plus the matching Playwright script from `package.json` (`npm run test:ops`, `test:vue2a`, …) for UI
changes. Report what you ran and what failed; then ask about push/PR (rule 1).
