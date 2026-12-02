# Working on Pegboard

## Launch for review

When asked to launch, run or review this app as it is (a local look; nothing is
being set up for a company), run these two lines from the checkout root
(the second with the version the first prints) and nothing else:

```sh
npm view @runeditrun/rer time dist-tags --json | node -e 'const p=JSON.parse(require("fs").readFileSync(0)),t=p.time,l=t[p["dist-tags"].latest];console.log(Object.keys(t).filter(v=>/^\d+\.\d+\.\d+$/.test(v)&&t[v]<=l&&Date.now()-Date.parse(t[v])>=6e5).sort((a,b)=>t[a]<t[b]?-1:1).pop())'
npx -y --cache .rer-home/npm @runeditrun/rer@VERSION dev
```

- It installs and sets up a fresh checkout by itself and prints progress; a
  first launch can take several minutes. Give the shell tool at least 10
  minutes. If the tool times out, run the same `rer dev` again: it resumes.
- Never run install, setup, reset or deploy for a review launch, and never ask
  for an email, port, password or answers file. These rules cover review
  launches only, not setting the seed up for a company.
- Give the owner the `RER_READY` address and the `RER_OPEN` link, and ask
  nothing. `RER_OPEN` is a credential: share it only with the owner, in this
  chat. Independently authored apps use their own declared sign-in flow.
- Stop the app with `rer dev --stop`. If a start is refused, the message names
  the cause and the next command: run that command.

Never install `rer` or change PATH for this. Every `rer` in this file means
`npx -y --cache .rer-home/npm @runeditrun/rer@VERSION`, run from the project folder (Node 22 or later;
with none, that is your first fix), so `rer dev` is that line followed by `dev`.
`VERSION` is one rer version for the whole session: the newest npm has listed for at least
10 minutes (for minutes after each publish, `@latest` can name a version npm cannot install yet).
Print it once with the first line of the launch block and write that number into every
command, as rer's own messages do.
A person who wants a bare `rer` can run `npx -y @runeditrun/rer cli install` themselves.

## Foundation and target

Read CONTRACT.md, ACCEPTANCE.md, OPERATIONS.md and RUN-LOCALLY.md before changing
behavior. Pegboard started as a technical foundation; CONTRACT.md's Status table
says which product clauses have code and tests, and a contract line is not
evidence that a feature exists. Do not add mock
application data, fake providers, placeholder product screens or fallback
behavior. The app wears the owner-approved look (app pick A, the Path view): build
every screen from the tokens and parts named in docs/LOOK.md, and keep
public/rer-theme.css within Base's theme grammar (the installer reads it).

Use the exact published @runeditrun/rer 0.2.85 pin. Public commands use bare rer
verbs; do not restore a vendored CLI. Base runtime copies and their origins live
in edition.json, sources.lock.json and base-copies.json. Keep recorded copies
verbatim and preserve migrations already applied by an owner. Refresh source
custody only after inspecting intentional edits.

For a real owner installation, run `rer install`, `rer setup` and `rer dev` from
this checkout. Enter the real owner mailbox in setup's prompt. Local dev opens
a real native owner session and suppresses external mail; complete first-run
setup at /setup. Keep private settings, sign-in links and archives out of logs
and source. Reset is destructive; `rer reset --yes` is never a routine repair.

The installed root is the shared Lobby. The static Run site is built with
`rer build --site` from src/site/pages.ts, with /contract from root CONTRACT.md.
Its deployment workflow is independent of Verify and gated by RUN_SITE_DEPLOY.
Run `rer describe` for supported operations. Local archive restore requires an
empty destination; no product move-in screen has been implemented.

Keep private handlers and direct server functions authorized with native sessions;
route guards alone are insufficient. Keep server-only code out of client bundles.
Unknown routes must remain real 404s. Do not claim hosted, provider or product
acceptance from a local structural check.

Run tests for touched public flows and typecheck. Keep the inherited foundation
tests intact. CI is the full verification wall. Stop only processes you started;
never use broad kill commands or stop another checkout. Do not print secrets.

## Lander-Regenerate

After changing a contract status row, run
`node scripts/contract-docs.mjs write PEG-059 PEG-057 PEG-007 PEG-078 PEG-003 PEG-018 PEG-031 PEG-027 PEG-015 PEG-036 PEG-012 PEG-016 PEG-044 PEG-025 PEG-127 PEG-037` then
`node scripts/contract-docs.mjs check PEG-059 PEG-057 PEG-007 PEG-078 PEG-003 PEG-018 PEG-031 PEG-027 PEG-015 PEG-036 PEG-012 PEG-016 PEG-044 PEG-025 PEG-127 PEG-037`.
Supply each changed clause ID as a separate argument. The generator updates
those acceptance rows and the summary counts from CONTRACT.md, preserves
unrelated legacy checklist rows, and generates docs/CLAIMS.md from all status
rows. Regenerate the source lock last, after staging new files.
