# CLAUDE.md - ZABAL Gamez

Canonical state + working conventions for this repo. Read this first. (Dated files
under `docs/` and `docs/research/` are point-in-time records, not current state -
trust this file over them where they disagree.)

## What this is
ZABAL Gamez = The ZAO's 3-month Build-A-Thon. A build event for the Farcaster/ZAO
ecosystem - NOT a video-game contest. June workshops, July open build, August Finals.
Free, open to anyone, any harness. Three tracks: **artist** (musical/visual),
**builder** (developer/aspiring), **creator** (media/distribution).

- **Repo:** zaodevz/zabalgames - static site + Vercel edge functions, also a Farcaster Mini App.
- **Production domain:** `zabalgamez.com` (with a Z). Old `zabalgames.com` 307-redirects to it.
- **Brand mark:** the arcade "ZABAL GAMEZ / INSERT COIN" pixel logo (`assets/logo-gamez.png`).

## Brand rules (hard)
No emojis. No em dashes (hyphens only). No crypto/web3/onchain jargon in public copy
("digital creators" / "builders" instead). "100+" for ZAO member count, never a
specific number. Tight, factual, warm.

## Current status - SEASON 1 IS COMPLETE (Finals ended 2026-08-30, season closed 2026-08-31)

**Champions, one per track: n3m (artist), ghostmintops (builder), uniquebeing404
(creator).** 31 recorded workshops, 31 projects from 15 people, six finalists across three
battles, every finalist paid from a 500 USDC pool. `data/season-1-results.json` is the
frozen record and `/results` renders it - treat that file as the source of truth for any
season figure, and if a number is wrong fix it there rather than on a page.

Each battle was decided on three signals: an open poll run on X from the WaveWarZ account,
the charts from live trading on WaveWarZ, and a judges panel. All three champions took all
three. The per-signal NUMBERS were never captured, so no margins are published anywhere -
do not invent them.

<!-- RECHECK 2026-11-01: late November is the Season 2 PREP window, not the season start - the two were being read as one date. If prep has not started by now, say so rather than repeating the target. The start itself is set separately and is not public; ask Zaal rather than inferring it from this line. -->
**Season 2 has no dates and no theme. Do not add any until Zaal sets them.** A second piece is
settled, and it is a REQUIREMENT rather than a format: **Season 2 must have mentors actually
committed before it runs.** Zaal 2026-09-13: the old "8 locked mentors" list came *"wayy before we
actually locked in all that"*, and *"we never really did the mentor thing well through season 1"*.
So **Season 1 never had a locked mentor roster** - any doc saying it did is describing a plan, not
a record, and `docs/research/695-context-prompt.md` was corrected to say so. Getting commitments is
an OWNER action (DMs, not repo work), and nothing should publish a Season 2 mentor until the person
has said yes. **The live footer strip on `/`, `/info` and `/live` renders `data/mentors.json` rows
with `locked: true` under "Season 1 support" - four names. Whether that is accurate is Zaal's to
confirm; do not edit or remove a named person's row on inference.**
<!-- RECHECK 2026-11-01: if Season 2 has dates by then, have mentors committed? If none has, this
     requirement is the thing blocking a Season 2 announcement, not a detail. -->
One piece of FORMAT is settled: **pitch week - everyone on the board pitches, recorded, three minutes, judges give
notes, notes are PUBLIC, non-scoring** (Zaal 2026-09-08, spec in `docs/season-2-pitch-week.md`). It is built out of the
existing recordings pipeline (`type: 'pitch'` in `data/recaps.json`) and the existing
Farcaster-verified comment threads, so it added no page and no endpoint. **Judges giving notes
means the panel has seen the work before the Finals - that was chosen deliberately, not
overlooked; do not "fix" it.** Nothing about pitch week is scored, and it must never gain a signals block - notes must not be
counted, ranked, averaged or aggregated, including comment counts. **Notes being public creates
one obligation: the pitch card on `/recordings` tells entrants up front that the panel's notes
on their work are public and written before the cut.** Keep that sentence if you rewrite the
copy - consent to public feedback is only informed if it comes before the pitch. The repo is written so it can sit untouched until then.

The site is a multi-surface Mini App - 67 top-level pages + 36 recording pages + the game
pages, 46 edge endpoints. Snapshot:
- Rebrand to ZABAL Gamez + zabalgamez.com is complete and deployed.
- Mini App manifest (`.well-known/farcaster.json`) is **self-hosted and signed** for
  zabalgamez.com (accountAssociation type:auth, FID 19640). Do NOT hand-edit the
  accountAssociation block - re-sign via Farcaster dev tools if the domain ever changes.
  **This is now enforced, not advisory** (2026-09-08): `validate.mjs` pins the signed block by
  sha256 and checks `header.fid`, `header.type` and the payload domain, because a hand-edit of
  `header` or `signature` used to pass - the manifest still parsed, the site still deployed,
  and the Mini App just stopped opening in Farcaster with nothing reporting it. If you re-sign
  deliberately, update `MANIFEST_AA_SHA256` in `scripts/validate.mjs` in the SAME commit so the
  pin always describes a block someone actually signed. `validate.mjs` also fails any
  `vercel.json` rewrite or redirect whose source would shadow `/.well-known/farcaster.json` -
  a catch-all like `/(.*)` or `/:path*` silently unregisters the Mini App.
- **Homepage is the Season 2 front door (2027-01-01, Zaal's call):** "Season 2 is coming. Who's
  ready?", one action (`/lead`), the newsletter, and a short "Season 1 is done" block. It states
  no dates, format, theme or mentors - keep it that way until Zaal sets them.
- **`/season-1` is the one home for Season 1** - champions, numbers, and links to every record
  page. Point Season 1 links there, not at `/`.
- **`/lead` is the Season 2 list** (Formspree, `form_source=zabal-gamez-season-2-ready`, optional
  `?src=` tag from social posts). It replaced the Season 1 "Join Now" form.
- `assets/site-nav.js` adds a "Season 1 is done" note to the pages in its `SEASON_1` list. It is an
  allow-list so a Season 2 page never picks it up by default.
- `/start`, `/invite`, `/content`, `/quest` and `/daily` were Season 1 join-now pages. They redirect
  (see `vercel.json`); the files are kept.
- In-feed share/embed image is the arcade card `assets/embed-card-gamez.png` (3:2).
- Activity backend is LIVE (`/api/activity` returns `configured:true`).
- **Recordings/content system is live:** `/recordings` archive, `/recaps`, `/speakers`,
  `/spaces`, `/farcaster-batches`, plus per-recording Farcaster-verified comment threads
  (`assets/recording-comments.js` + `/api/comments`, `/api/cast-comments`) and transcripts.
- **Submit stays open, the vote is RETIRED.** `/vote` and `/enter` both redirect to
  `/leaderboard`; `/winners` redirects to `/results`. `/submit` still accepts projects and
  says plainly that a submission does not enter Season 1. The pipeline as built: `/submit` -> AUTO-ACCEPTS a
  project onto the `/submissions` board immediately (no approval queue; moderation is
  delete-after via `/review`), then the community casts a quadratic vote at `/vote` on ALL
  live submissions (candidates = the board + the seed builders in `data/builder-submissions.json`,
  NOT a curated slate). One ballot per Farcaster FID, 100 credits/track, N votes cost N^2.
  Admin = Farcaster FID allowlist in `lib/auth.mjs` (19640 zaal, 1057869 imanafrikah) +
  optional `ADMIN_KEY` fallback. **The allowlist is PINNED by `scripts/test-auth.mjs`** (in the SessionStart hook): adding a
  third FID fails the test. Admin can hard-delete submissions from the public board, so widening
  that access must not be a quiet one-line diff - if it is intended, update `EXPECTED` in that
  test in the same commit and say who the person is. The test also pins that every `verifyAdmin`
  path fails closed, including a blank token and an unset or empty `ADMIN_KEY`. The old curated slate (`slate-admin`, `qv-slate-draft`) is
  retired. `data/vote-candidates.json` is now just the on/off `status` switch.
- **The Finals RAN and are settled.** Two people per track (finalists are people, not
  projects), six finalists, three head-to-head battles on WaveWarZ: artist 24 Aug, creator
  27 Aug, builder over 24 hours from noon 29 Aug. `/august` is the canonical Finals page and
  `/results` is the canonical result. Judges: Thy Revolution, Iman Afrikah and paperhandpapi
  on builder; Thy Revolution, N3M and **Candy Toybox** (`@CandyToyBoxYT1`) on creator; no
  panel recorded for artist. The creator third seat sat as a literal `null` until Zaal named
  her on 2026-09-07 - it came from him, not from any document, so nothing on disk can confirm
  it and nothing should be "corrected" against a file later. **Not the same person as the
  Candy (Samantha) in the `candy` skill, who owns wavewarz.info** - do not merge the two.
  **A much older design is still described in `docs/` and must not be treated as real** - a
  WaveWarZ-Base prediction market, a 72h trade window, Respect-weighted settlement voting,
  and a mentor embedded as a teammate for a 24h build + promote cycle. It was superseded and
  never ran. `/finals` and `/finals/live` are kept as the design record and both carry
  SUPERSEDED notices.
- **Engagement/games layer:** `/play` + `/game` (ZAO 2048, monthly $Zabal prize via
  `/api/game` + `monthly-winner`), `/pops` collectibles, live `raffle`, `/dream-leads`
  demand board, `/mindful`, `/graph` (Bonfire/ecosystem knowledge graph), `ref` referrals,
  `pfps` resolver. `/live` + `/today` are the "what's on now" surfaces (`live-status`,
  `present` heartbeat, `live-notify`).
- **Internal/ops pages:** `/status` (production board), `/crm` (roster), `/context` +
  `/install` (AI-harness context loaders), `/playbook`, `/research`, `/changelog`.

## Rate limiting fails CLOSED (fixed 2026-09-08)
`lib/rate-limit.mjs` guards the write endpoints (`submissions`, `profile`, `register`). Its
`checkLimit` used to `return true` when KV was unconfigured, so **a missing env var meant no
rate limiting at all** - while its own constructor comment said the in-memory map existed "to
degrade gracefully instead of failing open". Only the unconfigured path failed open, and it is
the worse case: a missing env var is silent and survives a whole deployment, a KV outage is
transient. Both paths now use the in-memory limiter. **Never make a limiter no-op; a limiter
that no-ops is not graceful, it is absent.** `scripts/test-rate-limit.mjs` pins this and runs
in the SessionStart hook - its first assertion fails loudly if the fail-open returns.

## Storage (IMPORTANT - read before any backend work)
The activity backend runs on **Upstash Redis** over the REST API (`/pipeline`,
Redis commands - no npm, zero-build edge functions). Env vars: `KV_REST_API_URL` +
`KV_REST_API_TOKEN` (Upstash Vercel integration injects these; code also accepts
`UPSTASH_REDIS_REST_*`). It is connected and live.

- We are NOT on Supabase for the activity backend. `db/supabase-activity.sql` was a
  short-lived migration that got reverted - it has been deleted. Do not reintroduce it.
- `db/schema.sql` is a SEPARATE, unwired Postgres schema originally drafted for a
  client-side Supabase submission gallery in `info.html`. That gallery (+ its Supabase
  CDN script and placeholder keys) has been REMOVED - the live submission system is
  `/submit` -> `/api/submissions` (Upstash Redis + `data/builder-submissions.json`) with
  the public board at `/submissions` (PR #559). `db/schema.sql` now has no consumer; treat
  it as dead unless a future Postgres-backed feature revives it.

## Architecture / key files
Static HTML + inline `<style>`/scripts per page, shared helpers in `assets/*.js`, edge
functions in `api/`. 60+ pages; not all listed here - this is the load-bearing set.

**Core public pages**
- `index.html` - homepage, the Season 2 front door.
- `season-1.html` - the Season 1 hub.
- `lead.html` - the Season 2 list: Formspree form.
- `info.html` - all-the-details; mentor Formspree form; Cal iframe. Points to the live
  submission system (`/submit`, `/submissions`); the old client-side Supabase form +
  gallery were removed (no external CDN, no placeholder keys).
- `enter.html` - July build entry: register a wallet + GitHub repo, building-in-public board.
- `play.html` / `game.html` - ZAO 2048 + arcade hub (monthly $Zabal top-10). **The arcade was
  culled 2026-09-08 on Zaal's call - "kill the arcade experiments, keep 2048".** 17 of 18
  `game/*.html` pages were deleted, leaving only `game/2048.html`. Measured first: every one of
  the 17 had **zero** stored scores, and `zabal:game:all:zao2048` was the only board with players
  in it. `api/game.mjs`'s `GAMES` map is trimmed to `zao2048` alone, so a score for a removed id
  returns "unknown game". Dead links were removed from `index.html`, `daily.html`, `play.html`,
  `game.html` and 2048's own chips, and the `/quiz` redirect went with its target.
  **Do not re-add a game page without adding its id to `GAMES` in the same commit**, and vice
  versa. `data/zao-trivia.json` is KEPT but orphaned - a curated question bank a Season 2 trivia
  could reuse; nothing reads it. `api/profile-track.mjs` survives the cull and is NOT orphaned:
  `assets/miniapp.js` still calls it. `clips.html` is unaffected.

- `finals.html` / `winners.html` / `leaderboard.html` / `projects.html` - Finals stack.
- `bounties.html` (claimable bounty board) / `grants.html` (verified funding programs) /
  `build-days.html` (July daily-build series) / `build-ideas.html` (community build board) /
  `media.html` - the build-funnel + content surfaces.
- `recordings.html` / `recaps.html` / `speakers.html` / `spaces.html` /
  `farcaster-batches.html` - the content/recordings system.
- `streams.html` - data streams + chronological timeline; per-entry Cast buttons.
- `live.html` / `today.html` - "what's on now" surfaces. `dream-leads.html`, `pops.html`,
  `mindful.html`, `graph.html`, `about.html`, `links.html`, `share.html`, `install.html`,
  `playbook.html`, `research.html`, `press.html` round out the public set. `mentor.html` +
  `p.html` are data-driven profile templates (load by handle).
- Internal/ops: `status.html` (production board), `crm.html` (roster), `context.html`
  (AI-harness context), `changelog.html`.

**Shared assets**
- `assets/miniapp.js` - Mini App SDK bootstrap + `window.ZABAL` helpers (composeCast,
  share, track, join, getUser, addApp, viewProfile, dreamVote, buildVote, likeComment,
  etc.). ES module from esm.sh.
- `assets/recording-comments.js` - drop-in Farcaster-verified comment thread (mount
  `#zg-comments`, self-configures from the URL path). `presence.js`, `share.js`,
  `site-nav.js`, `rec-nav.js`, `transcript.js` - the rest of the shared client helpers.

**Edge functions** (`api/*.mjs`, Vercel EDGE, Upstash Redis over REST; Quick Auth JWT
verified server-side, `DOMAIN = 'zabalgamez.com'`, JWKS from auth.farcaster.xyz; all
no-op gracefully without Redis env vars). **All Vercel crons are retired** (posting is
ZOE/ZOL's job now; `daily-cast.mjs` deleted; `workshop-reminders`/`monthly-winner`/
`commit-watcher`/`poidh-watcher` schedules removed - the endpoint files stay for possible
later re-scheduling). Endpoints across:
- *Activity/identity:* `track`, `activity`, `join`, `leaderboard`, `empire-leaderboard`
  (inverse - reads our tokenless empire FROM Empire Builder), `present`, `pfps`, `ref`.
- *Notifications:* `webhook`, `notify` (admin), `live-notify`, `live-status`.
- *Builds/Finals:* `register` + `commit-watcher` (retired cron), `builds`, `build-vote`,
  `finals-picks`, `monthly-winner` (retired cron).
- *Engagement:* `game`, `pops`, `raffle`, `dream-vote`, `comments`, `cast-comments`,
  `bonfire-ask`, `snap/signup`.

  **See `api/README.md` for the authoritative per-endpoint contracts.** That currency claim is
  now ENFORCED, not asserted: `scripts/check-api-docs.mjs` (inside `validate.mjs`) fails the
  build if an `api/*.mjs` has no contract heading, or if a documented route has no file unless
  its heading is marked REMOVED. It had drifted both ways - `api/points.mjs` and
  `api/export.mjs` were undocumented, and `daily-cast` kept a live contract for months after
  PR #574 deleted it, surviving the #669/#670 cleanup that existed to remove exactly that claim.

**Data + config**
- `data/workshop-leads.json` - schedule source of truth (curated file, not a DB).
- `data/` also holds content/registry JSON: `data-streams.json`, `streams/timeline.json`,
  `changelog.json`, `recaps.json`, `people.json`, `mentors.json`, `crm.json`,
  `dream-leads.json`, `finals.json`, `adoptable-projects.json`, `bonfire-graph.json`,
  `pfps.json`, `mindful.json`, `daily-updates.json`, `transcript-corrections.json`.
- `.well-known/farcaster.json` - Mini App manifest (signed).
- `vercel.json` - redirects + headers (cleanUrls; no rewrite touches `/.well-known/`).

## Integrations
- **Signups:** Formspree team form `https://formspree.io/f/mlgvvoyd` (lead, mentor,
  snap), each tagged by `form_source`.
- **Scheduling: CLOSED 2026-09-08.** The Cal.com embed and its direct link were removed
  from `/info`; the site now has **no** booking surface, and `/info` points at email or the
  /zabal group for Season 2 instead. Season 1 ended 2026-08-31 and the embed was still
  taking real bookings for workshops nobody would run.
  <!-- RECHECK 2026-10-01: are both event types still bookable? curl -o /dev/null -w %{http_code} -L each URL below. If Zaal has hidden or deleted them this whole paragraph is stale and should say so. -->
  **Two Cal.com event types are still live and still bookable by direct link** -
  `cal.com/zabal-gamez/workshop-session` and `cal.com/bettercallzaal/zabal-games-workshop-slot`
  (both HTTP 200 on 2026-09-08). Turning those off is a **Cal.com dashboard action only Zaal
  can do** - there is no Cal.com API key on the mac, so no session can do it for him. Until
  he does, a direct link still books. Do NOT re-embed either one; when Season 2 has dates,
  make a NEW event type, because these carry Season 1 availability.
- **Collectible: REMOVED 2026-09-04.** Every "Insert Coin" link to
  `collect.zabalgamez.com` (the shortlink forwarding to the retired Magnetiq magnet) was
  deleted from the site on Zaal's call - 125 anchors across 85 files, plus the entry in
  the `site-nav.js` directory panel and the two in `scripts/ingest-recording.mjs` that
  would have re-added it to every future recording page. **Do not reintroduce it.** The
  `INSERT COIN` wordmark in the footer and in `assets/logo-gamez.png` is brand, not a
  link, and stays.
- **Press:** `press.html` (`/press`) is the media kit; linked from every page footer.

## Git / PR conventions
- Work happens from web AND terminal sessions. ALWAYS `git fetch origin --prune` +
  `git pull --ff-only origin main` at the start of a session - commits have been
  stranded and storage decisions have diverged when this was skipped.
- Branch as `ws/<short-name>` off main. One PR = one finished unit of work.
- BEFORE EVERY commit or push, confirm the current branch's PR is still OPEN. Run
  `gh pr view <branch> --json state,number`. If it returns MERGED or CLOSED - or you
  are on `main` - STOP and branch fresh off updated main. Pushing onto an
  already-merged branch silently strands the commits: they build as Vercel Previews
  and look shipped, but never reach production. This is the single most common way
  work gets lost in this repo (happened on PR #54: the PR merged ~2 min after it was
  opened, and the next two commits pushed to the dead branch never made it to main).
- Do NOT open the PR until ALL commits for the unit are pushed. Once a PR is open,
  do NOT keep pushing new work to that branch - the user can merge at any moment. A
  follow-up request after a PR exists is a NEW branch off fresh main, not more commits
  on the old one.
- Push ALL commits, THEN open the PR, and confirm the branch is even with what you
  intend to merge.
- **You merge your own PRs. Set by Zaal 2026-09-08, in his words: "yes merging was right,
  keep doing it."** This REPLACES the old "the user merges PRs via GitHub" rule, which was
  written when he was doing it. What changed his mind: he said "merged" three times across
  2026-09-07/08 while #672-#675 all measured OPEN with `mergedAt:null` and none of the
  content on `main`, so the site kept publishing a wrong claim about a named person and the
  backup detector stayed unbuilt. The convention was costing more than it protected.
  Bounds, which did NOT change:
  - **Merged is not deployed, and deployed is not running.** Always verify by outcome after
    merging - content actually on `main`, then the live surface, then the thing itself. That
    discipline is what caught the un-merged PRs; it matters more now, not less.
  - Still one PR per finished unit; still never push new work onto a branch whose PR is
    already open (open a fresh branch off updated main instead).
  - Anything genuinely irreversible or outward-facing beyond a normal merge still gets
    confirmed first.
- **`--delete-branch` is a request, not a receipt - verify the head is gone.** 2026-09-08,
  PR #698: `gh pr merge 698 --squash --delete-branch` printed its fast-forward output and
  reported no error, and `ws/alltime-board` was still on `origin` twenty minutes later. Another
  lane's citation audit is what caught it, from a drifted branch count. This matters here more
  than in most repos because branch hygiene is load-bearing: a surviving head is where a later
  commit gets stranded and looks shipped. So after any merge, run
  `git fetch origin --prune && git ls-remote --heads origin` and confirm the count - the repo's
  at-rest state is **1** head, `main`. Delete a survivor with
  `git push origin --delete <branch>`, which does work.
  **Better: use `scripts/merge-pr.sh <pr-number>` and stop remembering.** It asserts the PR is
  OPEN first, merges, checks `mergedAt` is really set, measures the remote, deletes the head
  itself if it survived, re-measures, and exits non-zero unless the PR is merged AND the remote
  is clean. It also keeps the FULL merge output instead of piping it to `tail` - every
  observation of this bug so far came through a `tail`, which is itself a way to miss the
  answer.
  **It is reproducible, not a fluke: 4 for 4** - #698, #699 (the PR that added this rule, caught
  by the rule itself), #700 and #702. **Why it no-ops is still UNMEASURED, but four causes are
  now RULED OUT by measurement**, so nobody re-checks them:
  - **token scope** - `gh auth status` shows `repo`, sufficient to delete a ref.
  - **repo permission** - `git push origin --delete <branch>` succeeds every time, same creds.
  - **the API path** - `gh api -X DELETE repos/ZAODEVZ/zabalgames/git/refs/heads/<b>` deletes a
    ref cleanly (probed 2026-09-09 on a throwaway `tmp/delete-probe`: exit 0, ref gone).
  - **the moved-repo redirect** - the remote is `zaoDEVZ/zabalgames` and GitHub answers "This
    repository moved" with the canonical `ZAODEVZ`. Deletes travel that redirect fine.
  Also `gh pr merge --help` documents no exception: "Delete the local and remote branch after
  merge". What IS newly measured: **gh prints NOTHING for the merge at all** - no confirmation
  line, no warning - when its output is captured rather than shown. So "no error appeared" was
  never evidence; there was no output to contain one.
  **CAUSE FOUND 2026-09-09, and it was never a silent failure.** Run the merge under a pty
  (`script -q /dev/null gh pr merge <n> --squash --delete-branch`) and gh says exactly what it
  did:

      [OK] Squashed and merged pull request zaoDEVZ/zabalgames#704
      [OK] Deleted local branch ws/delete-branch-hypothesis-dead

  **"Deleted LOCAL branch" - and it never claims to have deleted the remote one.** gh 2.86.0
  here deletes the local branch only. It is doing what it reports; nothing is failing and no
  error is being swallowed.

  The reason five merges looked silent is that **gh suppresses those confirmation lines when
  stdout is not a terminal**, which is every time output is captured, piped or redirected. So
  the evidence was in the output all along and capturing the output is what hid it - the exact
  inverse of the usual `| tail` failure, and worth remembering as its own shape: *the act of
  recording changed what there was to record.*

  Ruled out along the way, each by probe, so nobody re-checks them: token scope (`repo` is
  present and sufficient); repo permission (`git push origin --delete` succeeds with the same
  credentials); the API delete path (`gh api -X DELETE .../git/refs/heads/<b>` - exit 0, ref
  gone); the moved-repo redirect (deletes travel it fine); and an unset `gh repo set-default`
  (set it, #703 still survived).

  <!-- RECHECK 2026-11-01: gh here is 2.86.0 and gh itself reports 2.100.0 available. If gh has
       been upgraded since, re-run one merge and see whether the remote branch goes on its own -
       if it does, this whole entry and the delete step in merge-pr.sh can be simplified. Do not
       upgrade gh just to find out; that is Zaal's machine. -->
  **The remedy stays the same and stays cheap:** `scripts/merge-pr.sh` deletes the remote head
  itself and verifies. It does not depend on which way this behaves.
- After a merge, re-sync main before new work. Never reuse a merged branch.

## THIS REPO IS PUBLIC - secrets are scanned, not trusted
`scripts/check-secrets.mjs` runs inside `validate.mjs`, so every push and every session start
scans all tracked text files for credential shapes: GitHub / OpenAI-Anthropic / AWS / Slack
tokens, private-key blocks, real JWTs, Upstash REST tokens, and any
`API_KEY|ADMIN_KEY|SECRET|TOKEN|PASSWORD = "..."` assignment.

Until 2026-09-08 this repo had **no secret guard at all** - no pre-commit hook, no gitleaks -
while the estate standard already required one for a public repo (research doc 1124; doc 2143
records ZAOOS running it as an active pre-commit guard). `redact-export.py` only ever covered
the KV export.

**If it fires on a real value: move it to an env var, and ROTATE it if it was already pushed** -
deleting the line does not remove it from git history. If it fires on a deliberate fake, add
the literal to `ALLOWED_LITERALS` **with the reason it is safe**. The allowlist holds shapes in
context (npm `integrity` lines, one named test fixture) and never whole files, because "skip
this file" is how a real key later hides in an allowlisted file.

## Is production serving what main says? `scripts/check-deployed.mjs`
"Merged is not deployed, and deployed is not running" is the standing bound, and until
2026-09-09 nothing in the repo could answer the first half - every check here asks a question
about the REPO. This one asks what the public is actually served: it sha256s each local page
against the deployed response.

That works because Vercel serves these files byte-for-byte. Measured: `diff` of `/about` against
`about.html` is empty, and four sampled pages hashed identically. So it is a real answer, not an
approximation.

```
node scripts/check-deployed.mjs           # the 6 pages that must not break
node scripts/check-deployed.mjs --all     # every tracked page
node scripts/check-deployed.mjs results august
```

**It is deliberately NOT in `validate.mjs`.** validate runs at every session start and must work
with no network; a check that goes red when the wifi drops teaches people to ignore a red run,
and an ignored guard is worse than none. Run this on demand and after a merge.

**A blind run is never green.** A page it could not read is `UNREACHABLE` and exits non-zero - it
never reports IN SYNC for something it did not fetch. `scripts/test-check-deployed.mjs` pins that
specifically, with no network of its own, because the failure it prevents is the one this estate
keeps paying for: a blind sensor reads as calm.

## Tests are discovered, not listed (fixed 2026-09-08)
`node scripts/test-all.mjs` runs **every** `scripts/test-*.mjs`, reports each, and exits
non-zero if any fail. The SessionStart hook is now just
`validate.mjs --quiet && test-all.mjs --quiet`.

It replaced a hand-maintained `&&` chain that hid two failures at once:
- **`test-crons.mjs` crashed on import** because it existed only to test `api/daily-cast.mjs`,
  which PR #574 deleted. `&&` short-circuits, so **every test after it never ran** - the hook
  listed seven tests and executed three. That dead file is deleted; there was nothing left for
  it to test.
- **`test-submission-pipeline.mjs` and `test-submission-email.mjs` were never in the chain.**
  The pipeline one had been failing since the switch to auto-accept, so it was left out rather
  than updated, leaving that pipeline unguarded while a test file implied otherwise.

So: **add a `scripts/test-*.mjs` and it runs - there is no wiring step to forget**, one failure
cannot mask another, and a test that cannot even import is reported as CRASHED rather than
skipped. Do not reintroduce a hand-listed test chain.

## Validate before pushing (no test suite)
- **One command: `node scripts/validate.mjs`** - runs all four checks below and exits
  non-zero on any failure. A SessionStart hook (`.claude/settings.json`) runs it
  with `--quiet` at the start of every session, so a broken repo state shows up
  immediately. Run it by hand before every push too.
- It covers: every tracked `*.json` parses; every `api/*.mjs` passes `node --check`;
  every classic inline `<script>` in `*.html` compiles; the manifest payload decodes
  to `{"domain":"zabalgamez.com"}` **and its signed block matches a pinned hash**; **per-signal capture**; **re-check dates**; and
  **generated-file drift** (all three below).

## Generated files must match their source - enforced
Six committed files are generated: `recordings/index.json`, `recordings.txt`, the JSON-LD in
`recordings.html`, `data/crm.json`, `crm.txt`, `crm.html`. Two are advertised on the site as
the machine surface (`/recordings/index.json`, `/recordings.txt` - "Structured JSON for
agents"), so a stale one is a wrong answer served confidently to anything that reads them.

`scripts/check-generated.mjs` regenerates, compares, **restores the originals in a `finally`
so the tree is never left modified**, and fails the build on a mismatch. Fix by running the
generator yourself and committing - never hand-edit a generated file.

This could not exist before 2026-09-08, because both generators stamped
`generated: new Date()`. That made every artifact differ from a fresh build **every day
regardless of content**, so a diff could not tell "the data changed and nobody rebuilt" from
"a day passed" - real drift was buried in date noise, and a check on it would have failed
daily and been switched off. Both now derive a `source` hash from their input instead, so
identical input gives identical bytes. Nothing consumed `generated` (checked before removing
it). **Do not reintroduce a build timestamp into a generated file.**

Not covered, deliberately: `scripts/resolve-pfps.mjs` writes `data/pfps.json` from remote
APIs, so its output legitimately changes when those do and cannot be deterministic.

## Time-bound claims must carry a re-check date - enforced
This repo's most expensive recurring failure is not a bug, it is **a claim that stays
true-looking after it stops being true.** PRs #669 and #670 existed entirely to clear six of
them out of these files, and the estate logged six more in a single day on 2026-09-08 -
including a "VPS down" line that had lanes avoiding a working machine for 16 days.

Structure beats intention: enforced rules run near 100%, honour-system rules 3-40%. So this
is enforced. **Any claim about a deadline, an external service, a program or a cycle carries:**

```
<!-- RECHECK YYYY-MM-DD: what to re-verify, and how -->
```

`scripts/check-recheck.mjs` runs inside `validate.mjs`, so it fires on every push and at
every session start. **It fails the build when a date has passed**, warns within 14 days, and
also fails a bare date with no "what to verify" text or an impossible date - a malformed
marker must not read as no marker.

**When it fails, the fix is NOT to bump the date.** Re-verify the claim, correct it if it
changed - at the top, where it is read - and then set the next date. Bumping a date on an
unverified claim reproduces exactly the failure this guards against.

Pick the date for when the claim would actually matter, not a round number. The backup one is
2026-10-24 because the canary should already be shouting by then; silence at that point means
the detector broke, not that the deadline moved.

## Per-signal capture - built 2026-09-08, for Season 2
Season 1 was decided on three signals (open poll on X, charts from live trading, judges
panel) and **the numbers behind all three were never written down while the battles ran.**
They are not private and not disputed - they are gone. Nothing complained at the time,
because nothing was watching.

`scripts/check-signals.mjs` is what complains now, and it runs inside `validate.mjs`, so it
fires on every push without anyone remembering it exists. **A battle whose `status` is
complete/done/settled must have every signal either captured or explicitly marked
`ran:false` with a reason - otherwise validate exits non-zero and the push is blocked.**

- Capture from the room in one line, do not hand-edit the JSON:
  `node scripts/record-signal.mjs builder poll --winner @handle --counts '@a=41,@b=17' --source 'X poll, called on air 01:02:11'`
  `capturedAt` is stamped automatically and `--source` is REQUIRED - a number with no
  provenance cannot be checked later. Nothing is written if any argument is bad.
- A signal that genuinely did not happen: `--did-not-run 'no panel for this battle'`.
  That is a different statement from an empty measurement, and the check treats it as one.
- **`null` means NOT CAPTURED. It never means zero.**
- Season 1's three battles carry `signalsUnrecoverable:true` with a reason and are exempted
  **by name and out loud** - the WARN lines print on every run on purpose, so the hole in
  the record stays visible instead of decaying into "the check passes". Recording a real
  number on a battle clears its exemption automatically.

## 3-month roadmap
The full June -> July -> August prep plan lives in `docs/season-1-roadmap-3month.md` -
every phase task split into `[OWNER]` (DMs, dates, assets) vs `[BUILD]` (repo work), with a
"what ready means" bar per phase. Read it for the arc; the list below is the near-term
owner-action subset.

## What's left (owner actions) - measured 2026-09-07

Season 1 close-out is done. Four of the seven items below were open only because
nobody had measured them; they are now answered. Three need a decision from Zaal.
**Every figure here was measured on 2026-09-07 - the working is in
`docs/season-1-closeout-audit-2026-09-07.md`. Read that before changing a season number.**

1. **CLOSED - the season figures DO reconcile. 31 is correct; do not change it.**
   The old entry here compared 31 projects against 21 KV documents and called it a
   mismatch. That used the wrong store. `GET /api/submissions?feed=projects` returns
   `count: 31` live - 16 rows from the KV board plus 15 seeded builder rows from
   `data/builder-submissions.json` (ghostmintops 7, branth 5, jdwalka 3). The 21
   `zabal:sub:v1:*` documents are prompt answers, not projects: 15 approved / 3 pending
   / 3 draft, of which one is `promptId: wip-test` and two are labelled
   `[QA TEST - please delete]`; none of the three reach the public feed. **15 people**
   is the one soft figure: the feed yields 17 distinct identities, two of which carry no
   usable identity (id 20 has a null builder, id 19's name is a bare URL). 17 minus those
   two is 15. Defensible, but a judgment call, not an extraction.
2. **HALF CLOSED 2026-09-07 - the creator third judge was Candy Toybox** (`@CandyToyBoxYT1`),
   named by Zaal. The `null` in `data/finals.json` was a gap, not a correct empty; it is
   filled, and `/august` names all three. Verified while filling it that **nothing computes
   over the judges array** - both renderers (`august.html`, `live.html`) map it and show a
   null as TBA, and `scripts/check-finals-render.mjs` counts battles-with-a-panel, not
   judges - so no count, average or table was ever computed over two. **Still open: the
   artist battle has no panel recorded at all.** Either one existed and was never written
   down, or it ran on poll and charts alone. Only Zaal closes that; do not guess.
3. **NEEDS ZAAL - per-signal numbers are unrecoverable.** Poll counts and trading figures
   for the three battles are in no store, no data file and no backup. They were never
   captured and cannot be reconstructed. Every surface names who took each signal and
   publishes no margin, which is correct. The live question is only whether Season 2
   instruments them at the time.
4. **CLOSED - Vercel Web Analytics is ON and collecting.** Measured from outside:
   `/_vercel/insights/script.js` returns 200 with 3106 bytes of real runtime, and a POST
   to `/_vercel/insights/view` returns 200. A project with Analytics disabled does
   neither. Six public pages were carrying no tag at all (`august.html` - the canonical
   Finals page - plus `guest`, `links`, `media`, `status`, `wins`); all six were tagged
   on 2026-09-07. Coverage is 66/67 top-level pages; `referrers.html` is a redirect stub
   and correctly has none.
5. **NEEDS ZAAL (dashboard) - Cal.com.** Two booking pages are live and both still accept
   bookings for a finished season: `cal.com/zabal-gamez/workshop-session` (the one the
   site links, from `info.html`) and `cal.com/bettercallzaal/zabal-games-workshop-slot`
   (not linked anywhere). Decide whether to close them or leave them open for Season 2,
   and add handle/topic/format/notes questions to whichever survives. Repo-side there is
   nothing to do.
6. **CLOSED as a triage; the decisions are one tap each.** `git branch -r --no-merged`
   lists 25, which overcounts - a squash merge changes the patch id and the branch keeps
   looking unmerged. Measured: **10 are dead** (fully landed; `ws/home-season1-showcase`
   and `ws/retire-magnetiq-endpoint` were verified by content, not by patch id, and
   nothing is stranded on either), **3 are superseded**
   (`ws/retire-loops-magnetiq-2026-08-27`, `ws/adoptable-seeking-maintainer`, and
   `claude/submissions-org-finals-post-n05sij`, whose 9 commits all move the season to
   the retired loops.house), **4 are byte-identical copies of one thing** - closed PR #584
   SIWE wallet login, at tip `19708ef` - and **6 hold genuinely unlanded work**. The full
   table is in the audit doc.
   **Two branches were deleted 2026-09-07 on Zaal's call** - `ws/sopha-fireside`
   (`c59cf45`) and `rescue/orphan-8668183-azkal-flowstage` (`8668183`), both duplicates.
   Their SHAs are recorded in the audit doc; restore with
   `git push origin <sha>:refs/heads/<name>`. Everything else is untouched.
   **CORRECTED 2026-09-07:** an earlier version of this list said `ws/sopha-fireside` and
   `rescue/orphan-8668183-azkal-flowstage` were the only copy of two recordings. **They
   are not - both sessions are already on `main` and main's copy is strictly better.**
   Sopha is `/recordings/5` (2,762 timestamped words vs the branch's 1,864); AZKAL is
   `/recordings/27` (5,258 words *and* `youtu.be/U_Eubs-2_Yo`, vs the branch's 5,192 with
   no video). Both branches are earlier drafts, and re-landing either is a regression.
   The branch diffs looked like new files only because the slugs differ - **check by
   session (date + presenter) against `data/recaps.json`, never by transcript filename.**
   The gaps at `recordings/21` and `recordings/26` are unallocated numbers, unrelated.
7. **NEEDS ZAAL - two recorded workshops were never published.** Found 2026-09-09 by diffing
   the transcripts on disk against `data/recaps.json`; `scripts/check-unpublished-sessions.mjs`
   reports them on every run now (it REPORTS, it does not fail the build - airing someone's
   session is your call, not a build gate).
   - **Nemesis (`@nemesis.love`), 2026-06-22, creator track** - a 2,922-word transcript titled
     "ZABAL GAMEZ Workshop w/Nemesis" sits at
     `data/streams/zabal-games-workshops/raw/transcripts/2026-06-22-nemesis-creator-journey.md`.
     There is **no recap entry, no recording page, and zero mentions on the live `/speakers` and
     `/recordings`**. Someone presented, was recorded and transcribed, and it never aired.
   - **Dan Singjoy part 1, 2026-06-20** - `...-eden-fractal-pt1.md`, 2,413 words. `/recordings/16`
     links the sibling file only, so part 1 is reachable from nowhere.
   **CLOSED 2026-09-09 by Zaal: they are the same person. `Nemesis @nemesis.love` IS `@n3m`.**
   His words: "yes, they're the same person, it's n3m". So the creator-track presenter from Zambia
   in the 2026-06-22 session and `LadyrynNemesis @n3m`, the **artist champion** in
   `data/finals.json` and `data/season-1-results.json`, are one person. It came from him, not from
   any file - nothing on disk states it, so **do not "correct" this against the repo later**, and
   do not re-open it because the handles differ.
   Note the track difference is NOT a contradiction and must not be "fixed": she presented a
   **creator-track** workshop and competed in the **artist** track. A person can do both.
   What the earlier note got right, and is worth keeping as method: `@n3m` and `LadyrynNemesis`
   were proven one record from disk (same handle, same `songchainn.xyz/n3m3sis/the-call-out` URL),
   while the `@nemesis.love` link was NOT derivable and was left open rather than guessed. Guessing
   would have put a name on a public page about a named person; asking cost one sentence.
   If you publish either, add the `data/recaps.json` entry and generate with
   `scripts/ingest-recording.mjs`, **backfilling the manifest from any existing recap first** -
   run cold it rebuilt a live page as a placeholder and deleted a video link (`/recordings/27`).

8. **Season 2 prep** - target late November. **That is the PREP window, not the season start** (Zaal 2026-09-13); the start is a separate, non-public date - ask him, do not infer one from this. Ideas and Zaal's pitch-week suggestion are in
   `docs/season-2-ideas.md`. Set nothing public until dates and format exist. Note the
   hard dependency in the next section: late-November prep starts *after* the backup
   switches itself off.

### The one scheduled job, and the date it dies (READ IT LIVE, it moves)

`.github/workflows/kv-backup.yml` is the repo's only scheduled workflow. GitHub disables
scheduled workflows after 60 days of repository inactivity - silently, with no failing run
and no error anywhere.

**DO NOT WRITE THE DEADLINE DOWN AS A FIXED DATE. It moves 60 days out every time a person
commits - that is the mechanism, not a fault.** Three records already disagree because each
was correct when written: this file said 2026-11-06, the vault status said 2026-11-07, and
`GET /api/backup-health` said **2026-11-08** on 2026-09-09 after that night's commits. None
of them was wrong; they were snapshots of a moving number, and a reader comparing two of them
would reasonably conclude something had broken.

So the deadline has exactly one honest source, and it is live:

```
curl -s https://zabalgamez.com/api/backup-health | python3 -m json.tool
  .inactivity.disablesAt   the date it would be disabled
  .inactivity.daysLeft     how long is left
  .workflow.state          "active" while GitHub still runs it
  .backup.ageHours         how long since the last successful backup commit
```

Measured 2026-09-07 and still true: workflow state `active`, last five scheduled runs all
`success`. Genuinely UNMEASURED: whether the workflow's own bot commits reset the clock. They
are pushed with `GITHUB_TOKEN`, widely reported not to count, and the repo cannot measure that
from the inside - so the endpoint assumes they do NOT, which is the pessimistic reading on
purpose. If bot commits do count, the real deadline is later than reported, never earlier.

When it stops, two things stop: the nightly backup, and the daily authenticated
`/api/export` call that is also what keeps the Upstash free tier warm. Manual saves: hit
"Run workflow" (it has `workflow_dispatch`), or push any commit.

<!-- RECHECK 2026-10-24: read daysLeft from https://zabalgamez.com/api/backup-health FIRST, then
     judge. The canary goes red only at daysLeft <= 14, so:
       daysLeft > 14 and the canary silent   = CORRECT, nothing is wrong, re-date this marker
       daysLeft <= 14 and the canary silent  = the DETECTOR broke; do not conclude the deadline moved
       daysLeft <= 14 and the canary failing = working as designed; hit Run workflow or push a commit
     The previous version of this marker asserted "by now it should already be failing" - which was
     true for a 2026-11-07 deadline and FALSE once ordinary commits pushed it to 2026-11-08, since
     the canary would then not red until 2026-10-25. A dated instruction whose premise moves on its
     own will hand the next reader a confident wrong conclusion. Verify the state, do not assume it.
     Also: gh run list --workflow=kv-backup.yml -->
**There is a detector now, built 2026-09-07, on two legs with different failure modes:**

1. **`keepalive-canary`**, a second job in `kv-backup.yml`. It runs alongside the backup
   (never after it, so a warning cannot mask or block a good backup) and **fails on purpose**
   once the deadline is within 14 days. A failed run is something GitHub emails about, so it
   reaches someone without their remembering to look. This leg only works while the workflow
   still runs - which is exactly the window before it dies.
2. **`GET /api/backup-health`**, an edge endpoint that measures from OUTSIDE the repo, so it
   keeps reporting after the workflow is switched off. Keyless, via the public GitHub API:
   last commit to `backups/kv-latest.json`, last commit by a person, and whether the workflow
   is still `active`. `/status` renders it above the recordings pipeline.

**`measured:false` means blind, and `healthy` is then `null`, never `true`.** `/status` shows
that as UNMEASURED with a dashed border. A check that reports "fine" while it cannot see turns
an outage into a reassurance, which is worse than no check.

## Live links (do not break)
- Season 1 results (canonical): https://zabalgamez.com/results
- The Finals record: https://zabalgamez.com/august
- Luma calendar: https://luma.com/zao
- /zabal channel + group chat: farcaster.xyz/~/group/TTUJf88kRNt2s7Yb-KL0xQ

## Decision history
The "why" behind the format lives in `docs/research/701-canonical-state.md` (canonical
decisions) and the numbered research docs. The reframe to the current positioning is in
`docs/positioning-2026-05-29.md` + `docs/foundercheck-reframe-2026-05-29.md`.
Backend/policy resolutions from the 2026-06-04 activity-backend audit (join idempotency,
register hybrid identity + ownership proof, July judging, public-count) are in
`docs/audit-decisions-2026-06-04.md`. Workshop 1 recap: `docs/workshop-1-empire-builder-recap-2026-06-04.md`.

## ICM Context Boxes (AI-readable ZAO context)

Fetch a box to load grounded context on any ZAO project or person:
- `curl -s https://useicm.com/api/objects/<id>/llm.txt` ; directory https://thezao.xyz/list
- Start box: **zao-assistant** `icm_-hsPHePpqX01RovoB_SEqA` (links to thezao, bettercallzaal, zabalgamez, wavewarz, farcaster, fractal, poidh, zuke, zao-festivals, coc-concertz, zao-newsletter, loop-engineering, milk-road).
- Source of truth: `research/identity/icm-boxes/` in ZAOOS.
