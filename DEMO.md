# Pegboard demo

`rer demo` opens a fresh, signed-in Pegboard Demo as Wes Holloway. Projects
lists Harbor Coffee’s retail packaging launch. Open it to see work across
To do, Doing and Done, including a printer proof, a dependency chain and the
first shipment milestone. The related records populate the team, personal
tasks, timeline, workload, portfolio, goals, reports, time, recurring work,
intake and review screens.

`src/demo.ts` writes the sample once per demo copy. Each visitor can edit the
sample or create their own work in that copy. A new regular installation
opens with an empty project list.

Base's demo wrapper supplies the title and brand suffix, with no top bar or outbox.
Invitations succeed with mail silently suppressed. Public reads run normally;
effects that reach people or third parties return demo success without sending.
These guards apply only to demos, never an owner production installation.

Local data lives under `.rer/demo/` and is erased on stop, separate from the
owner's `.wrangler/state`. Each hosted visitor gets an isolated native Worker
with SQLite storage, erased after 60 minutes or 15 idle minutes.

`rer deploy --demo` hosts https://demo.run-pegboard.com/ with Turnstile and
one-click owner sign-in. `.github/workflows/run-demo.yml` also supports the
separate measurement-token-gated test host and removal. See Base's
[demo adoption guide](https://github.com/runeditrun/base/blob/rer-v0.2.75/default-seed/DEMO.md).
