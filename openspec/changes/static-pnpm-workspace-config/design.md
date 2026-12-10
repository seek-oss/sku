## Context

Today, sku's recommended pnpm settings live in `pnpm-plugin-sku`, a pnpm config dependency.

Projects install it via `pnpm add --config pnpm-plugin-sku`. pnpm merges the defaults into its effective config at runtime through the plugin's `updateConfig` hook.

This has three problems:

1. Tooling blindness: pnpm computes the effective config at runtime.
   Tools that read `pnpm-workspace.yaml` statically (Renovate being the painful one) cannot see settings like `minimumReleaseAge`.
2. Machinery: the plugin forces a pnpm v10 gate in create's `installDependencies`. It also forces a runtime detection step (`getPnpmConfigDependencies`, working around pnpm#9797) and a persistent `validatePnpmConfig` caution banner.
3. Accidental merge rules: sku's `updateConfig` hook decides who wins (sku or the user), not pnpm. The outcome was never chosen per setting.
   Single-value settings are write-if-absent (user wins). Objects are plugin-wins per key. The plugin appends arrays at runtime (can duplicate).
   Each setting inherited whatever the generic merge loop did for its value type. No deliberate decision exists about who wins for any given key.

`@sku-lib/create` already writes the full config statically into new projects' `pnpm-workspace.yaml` (via `generatePnpmWorkspaceYaml`, importing `pnpm-plugin-sku/config`).

New projects carry both the static file and the plugin.

The plugin's only unique value is propagating updated defaults to existing projects. This design replaces that with direct file sync.

Sku deprecates the plugin package. It stays in the monorepo and on npm, but receives no further updates. Projects no longer install it.

The constraint that shapes the whole design: this ships as a **major, breaking release**.

None of the sync machinery exists in a released sku version. The plugin is the whole mechanism today. The sync, its entry points, and the marker system are all new in this change.

The change ships as a major because enforcement is breaking: `sku lint` gains a check that fails on drift, and `sku format` rewrites a committed config file. A minor could only offer an additive, opt-in sync that never rewrites user-set values. Enforcement was chosen over that split, so a major it is.

Enforcement is therefore unconditional for sku-managed values. The sync's entry points are `sku lint` (check), `sku format` (write), and the explicit `sku configure workspace` subcommand for monorepo workspace roots. Lint and format are the commands users already expect to check and fix their repos.

## Goals / Non-Goals

**Goals:**

- Sku writes its recommended pnpm settings statically into existing `pnpm-workspace.yaml` files. It keeps them in sync through a single code path. Users reach that path through `sku lint` (read-only check), `sku format` (enforcing write), and `sku configure workspace` (enforcing write, or read-only check with `--check`, targeted at the workspace root).
- Enforcement is unconditional for sku-managed values. Sku adds missing values. It rewrites drifted marked values in both directions. It removes retired marked entries, on every `sku format`.
- `sku lint` fails on any managed drift. This includes missing managed keys, pending adoptions, retired marked entries, and a lingering `pnpm-plugin-sku` config dependency. Failures direct users to `sku format`.
- Uniform ownership: the `[sku_managed]` marker is load-bearing for every value kind, including single-value settings.
  Unmarked values are user-managed. Sku always preserves them.
- Lint logs user-managed drift (unmarked values that differ from sku's defaults) as info. It never fails the run for that drift.
- Sku logs all changes. Sku does not touch an already-aligned file. That file stays silent.
- Sku preserves unmanaged keys and user-managed entries in `pnpm-workspace.yaml`.
  Sku replaces comments on values that become sku-managed with the sku marker.
- `sku format` removes `pnpm-plugin-sku` from consumer projects (it strips the `configDependencies` entry). Sku removes the v10/plugin validation machinery.
- No new runtime dependencies beyond `yaml` (already used by `@sku-lib/create`).

**Non-Goals:**

- Syncing on any command other than `sku lint`, `sku format`, and the `sku configure workspace` subcommand.
  Postinstall and bare `sku configure` no longer run the sync.
- Never-downgrade or strength ordering for `trustPolicy` or `minimumReleaseAge`. Rejected. Managed means enforced, full stop.
- Reviving `skuSkipConfigure` or `skuSkipPostInstall` as gates for the sync. Those flags gated the old configure-time path and no longer apply.
  The `managedWorkspace` config option is the single deliberate wholesale opt-out (see its decision below). Beyond it, the per-value marker is the only opt-out.
- A negative marker (for example `[user_managed]`) to pre-emptively pin values that currently match sku's defaults.
  See the silent-pin trade-off in the ownership decision.
- Removing or unpublishing `pnpm-plugin-sku`. The package is deprecated but stays in the monorepo and on npm.
- Creating `pnpm-workspace.yaml` in existing projects that lack one (see the decision below).
- Telling users to run `pnpm install` after migration. pnpm already prompts for install when running commands after pnpm-workspace file changes. Or pnpm will run an install automatically.

## Decisions

### Decision: Static file sync over runtime plugin

Write settings directly into `pnpm-workspace.yaml` rather than injecting them through a config dependency.

- Over keeping the plugin: the plugin is invisible to static tooling (the core problem). It also drags the v10 gate, detection workaround, and validation banner with it.
- Over write-once (create-time only): existing projects would never receive updated defaults.
  Lint-gated sync restores the propagation the plugin provided, with honest, git-visible diffs.
- Over `pnpm config set` automation: not reliable for writing workspace settings.
  Direct YAML editing gives full control over comments and formatting.

### Decision: Check/fix split on lint and format

The sync runs in exactly two places. `sku lint` is a read-only check. `sku format` is an enforcing write.

The lint check joins the existing `runLintChecks` list (alongside TypeScript, Prettier, and ESLint) as a "pnpm workspace" check. The format step joins ESLint fix and Prettier write.

This mirrors the check/write mental model Prettier already gives users.

- Over sync-on-every-command (the original minor design): lint and format already run in CI and locally, so they are the natural enforcement surface.
  Other commands should not mutate a committed config file as a side effect. Postinstall writes are effectively invisible, because users do not expect file changes during install.
- Over enforcing on `sku configure` instead: a manual command nobody runs cannot enforce anything.
  A lint failure forces the issue exactly once per drift event, in the place CI already gates.
  This rationale is about enforcement. The `sku configure workspace` subcommand added below is an explicit bootstrap path for a file lint and format cannot reach, not an enforcement surface.
- The engine splits into computing required changes (pure) and applying them. Lint's check is then the same logic as format's write. No mode threads through the sync helpers.
  The check reports two channels: required managed changes (fail) and user-managed drift advisories (info).
- Consequence, accepted: every sku release that changes defaults fails CI lint fleet-wide until each project runs `sku format` and commits.
  This is the propagation mechanism that replaces the plugin's runtime injection. The major bump makes it explicit. The fix is always the same one command.

### Decision: Uniform marker-based ownership

Everything sku writes carries a `[sku_managed]` marker at the end of its comment, after any explanatory text (`# 3 days [sku_managed]`).

The marker is load-bearing for every value kind. That includes single-value settings, object-setting keys, and array entries alike.

Detection matches the marker anywhere in a comment. A user can annotate a marked value without losing sku ownership.

- Marked values are sku-managed. Sku adds them when missing. It rewrites them when drifted (in both directions). It removes them when retired. This happens on every `sku format`.
- Unmarked values are user-managed. Sku always preserves them. It never writes or removes them.
  Removing a value's marker is the only per-value opt-out.
- Adoption: sku marks unmarked values that exactly match its current defaults on `sku format`. Their pending adoption fails `sku lint`.
  Without adoption, projects created by the marker-less writer would keep every value user-managed forever. Default changes would never propagate to them.
  The rule is deliberately stateless. The sync never asks who added a value. It only asks whether the value carries the marker and whether it matches a default.
- Re-alignment path for user-managed drift: edit the value to match sku's default (the next format adopts it). Or remove the value entirely and let the next `sku format` add it again as managed.
- Accepted trap (silent pins): a value matching today's default cannot be pre-emptively pinned. Adoption marks it. A future default change rewrites it forcefully.
  Pinning is only possible after sku diverges, by removing the marker then.
  Accepted: sku's values are the recommendation and consumers should track them. A negative-marker mechanism is machinery for a rare case.
- Retired entries: sku scopes removal strictly to marked entries.
  An unmarked retired entry no longer matches a default. Sku never adopts it again and never removes it. It is pure user data. Lint stays silent about it.
- When sku adopts or overwrites a value, it replaces existing comments with the sku marker (and any sku explanatory comment).
  Sku never rewrites a file whose values and markers already match sku's defaults.
- Over fixed ownership per setting kind (the minor design, where single-value markers were informational): one rule for everything is simpler to reason about. It is what makes user-managed single values, and therefore lint's info channel, coherent.
- Over block-level markers: per-value marking keeps user-added entries in a merged list visually distinct and untouched.
- The object policy assumes a flat map (key → single value), which is all `allowBuilds` is.
  A future nested object setting would need its own merge policy. Per-entry markers cannot express ownership of a subtree.

### Decision: Lint failures and info advisories

`sku lint` fails when the file requires managed changes:

- A managed setting or entry is missing.
- A marked value differs from sku's current default.
- Sku retired a marked entry.
- An unmarked value matches a default but is not yet adopted.
- `pnpm-plugin-sku` is present in `configDependencies`.

Failures name the key and the current and recommended states. The lint output directs the user to `sku format` once at the end of the run, so individual failure messages stay free of fix instructions.

Lint logs unmarked values that differ from sku's defaults as info. The log names the key, both values, and the re-alignment paths. These logs never fail the run.

- Over warnings on every command (the minor design's drift warnings): the `validatePnpmConfig` banner proved users learn to ignore banners.
  A lint failure is unignorable because it gates CI.
- Over failing on user-managed drift: sku advises on values it does not own but never blocks on them.
  The ownership boundary stays honest. Enforcement applies exactly to the marked set.
- Pending adoption fails lint (rather than passing silently) so that adoption happens. Otherwise marker-less files pass forever. Future default changes would only ever produce info logs. The org policy would never land on those projects.

### Decision: `yaml` (eemeli) for file manipulation

Comment-preserving Document API, already a runtime dependency of `@sku-lib/create`.

Added as a runtime dependency of `sku`.

- Over a config-management library: the merge policies are opinionated enough that generic merge libraries buy nothing.
- Over `@pnpm/config` for writing: it is a reader/typings package.

### Decision: Defaults live in `@sku-private/utils`

The defaults module (values, setting groups, marker handling) moves from `pnpm-plugin-sku` into `@sku-private/utils`.

The security-relevant defaults are `strictDepBuilds: true` and `trustPolicy: 'no-downgrade'`.

Build bundles it into both `sku` and `@sku-lib/create` at build time. That is a single source of truth for create-time file generation, the lint check, and the format write.

- Create does not keep its own `pnpm-workspace.yaml` writer.
  It calls the same sync function `sku format` uses. Create permits file creation, because scaffolding is an explicit opt-in. Create and `sku format` then produce the same output by construction rather than by keeping two writers in agreement.
- Create still writes the file before dependency installation, for two reasons. Sku's settings should apply to the very first install. The file also marks the new project as its own workspace root so pnpm does not resolve it against a parent workspace.
- The sync function therefore takes two call-site options. Only create and the `sku configure workspace` subcommand may create the file. The other option is check versus write, for lint versus format.

### Decision: Lint and format never create `pnpm-workspace.yaml` in existing projects

On `sku lint` and `sku format`, the sync only runs when `pnpm-workspace.yaml` already exists.

- Config dependencies can only be declared in `pnpm-workspace.yaml`. A project without the file never had `pnpm-plugin-sku`.
  Creating the file from an implicit entry point would impose sku's pnpm policy on projects that never opted into it.
- Creating the file also newly marks the directory as a workspace root. That changes how pnpm resolves the project.
- On `sku lint` and `sku format`, the sync targets the directory sku runs in, not the lockfile root. In monorepos the lockfile root can be an ancestor directory shared by many packages.
  Targeting it would check, and on `sku format` rewrite, a parent workspace's file the package does not own.
  The explicit `sku configure workspace` subcommand is the exception: it targets the lockfile root because the user has explicitly asked to configure the workspace.
- This makes "no file" the de-facto full opt-out for lint and format. The lint check passes silently. Format writes nothing.
  A package without its own file stays opted out even inside a parent workspace.
  For projects that keep the file but self-manage it, `managedWorkspace: false` is the explicit opt-out.
- Create still writes the file for new projects. Scaffolding is an explicit opt-in. Create needs the file before the first install.
- The `sku configure workspace` subcommand is the other explicit exception: it creates the file at the workspace root when missing.
  Running an explicit "configure my workspace" command is the same kind of opt-in as scaffolding — the user has directly asked sku to set the workspace up.
  Its `--check` flag correspondingly fails when the file is missing, since the write mode would have created it.

### Decision: Plugin migration is part of the sync

When the sync finds `pnpm-plugin-sku` in `configDependencies`, `sku format` removes the entry (and the `configDependencies` key if emptied) and logs the migration. Its presence fails `sku lint`.

This is sku's own entry, not user data.

Leaving it would mean the plugin keeps runtime-merging underneath the static file. Renovate would keep breaking.

Removing the plugin alongside the static writes preserves the effective pnpm config:

- Single-value settings: the plugin merged write-if-absent, so file values already won. Missing keys get the same defaults the plugin was injecting.
- Arrays: the plugin appended its current entries at runtime. The static union is the same set, deduped.
- Object settings (currently only `allowBuilds`): the one real difference.
  The plugin won per key at runtime. After removal, a conflicting user value in the file wins instead.
  This only affects projects that deliberately overrode a sku-owned key. It flips behaviour toward the user's stated intent.
  Documented in the changeset.
- Nothing in the wild carries `[sku_managed]` markers yet (the minor never shipped). The migration cannot forcefully rewrite any existing value. Every pre-existing value is unmarked. Sku adopts unmarked values when they match defaults. Sku preserves them (as user-managed drift, info-logged by lint) when they do not.
  Forceful rewrites only ever apply to values sku itself wrote.

### Decision: No pnpm version gate

Verified by spike: pnpm 9.15.9, 10.0.0, and 10.13.0 silently ignore unknown keys in `pnpm-workspace.yaml`.

Re-tested for this change: pnpm 11.24.0 and 12.2.1 print a warning naming the unrecognized settings, then ignore them.

Installs succeed in every tested version.

Settings take effect when the project's pnpm understands them. This does not affect older and newer pnpm.

Sku removes `isAtLeastPnpmV10` and `isAtLeastRecommendedPnpmVersion` along with the validation banner.

If a future pnpm turns unknown settings into an error, or removes a setting sku manages, the defaults module may need per-version value sets.

Out of scope for this change.

### Decision: Entry-point gating

The sync never runs from `configureApp`. No configuration-enabled command, postinstall, or bare `sku configure` runs it.
The `sku configure workspace` subcommand is the single explicit exception. See the next decision.

Released sku's configure and postinstall paths carried the plugin validation machinery. This change removes that machinery rather than replacing it. `skuSkipConfigure` and `skuSkipPostInstall` gated that old path and do not apply to the sync. No package.json skip flag replaces them.

- Per-value marker removal is the documented per-value opt-out. Removing the whole file remains a full opt-out (the sync never creates it).
  The `managedWorkspace` config option is the full opt-out for projects that keep the file. See the next decision.
- The `rootDir` and pnpm-project gates move from `configureApp` into the lint check and format step themselves.
- `sku lint` and `sku format` still run `configureProject` for their other needs (eslint config, tsconfig, ignore files). Only the pnpm-workspace sync leaves `configureApp`.

### Decision: `managedWorkspace` config opt-out

Sku config gains a `managedWorkspace` boolean option, defaulting to `true`. When `false`, the `sku lint` pnpm workspace check and the `sku format` sync are skipped entirely.

This reverses the earlier "no wholesale skip flag" position. The gap it fills: a project that keeps its `pnpm-workspace.yaml` but wants to fully self-manage its pnpm config.
Deleting the file is not always acceptable (the project may have its own settings, or need the workspace-root marker), and per-value marker removal cannot express full self-management: any unmarked value that exactly matches a sku default fails lint as pending adoption, so a self-managing project would have to keep every value different from sku's defaults.

- Scope is lint and format only. The `sku configure workspace` subcommand is not gated: it is an explicit invocation, and it does not read a sku config file, so gating it would break its `pnpm dlx` self-containment.
  Create-time file generation is not gated either.
- The skip is total and silent. Lint passes with no workspace output, including no `pnpm-plugin-sku` migration failure. Format writes nothing.
  An opted-out project keeps runtime plugin injection by choice; a half-gate that still forces the migration would be neither honest opt-out nor coherent enforcement.
- Default `true` preserves the breaking-change story: projects that never set the option get full enforcement.
- Granularity is per package. Each package's own sku config gates its own lint and format runs. The workspace root's file is only reachable through the ungated subcommand, so a monorepo opts out package by package and by simply not running `sku configure workspace --check` in CI.

### Decision: Workspace subcommand for monorepo roots

A new `sku configure workspace` subcommand runs the sync against the `pnpm-workspace.yaml` at the workspace root (the lockfile root). This makes the sync accessible to monorepos, where the file lives above the package directories that sku commands usually run in.

- Over a `sku configure --workspace` flag: the flag could not mean "run full configure at the root". `configureApp` emits app-centric config (tsconfig entry paths, `.ssl` certs) that is incoherent at a monorepo root. It could only mean "run just the pnpm sync". That is a mode flag: a flag that selects a different job rather than changing how the command does its job. CLI convention puts different jobs in subcommands (cf. `git checkout` splitting into `git switch` and `git restore`). The repo already has the `sku translations <command>` precedent.
- Over `--workspace` flags on lint and format: those commands run project-level checks (tsc, Prettier, ESLint) alongside the pnpm check. A flag that narrows them to only the workspace check is the same mode-flag smell. A flag that merely retargets the pnpm check at the root makes `pnpm -r lint` check the same root file once per package.
- Over config-driven retargeting (an option in each package's sku config): each package would declare the org policy separately. New packages can forget it. Removing it from one package silently un-gates the root file.
- Over walking up to the nearest `pnpm-workspace.yaml` on lint and format: rejected in the never-create decision. Walking up would force-enrol every package in a monorepo into a parent file it does not own, removing the per-package opt-out.
- The subcommand targets the lockfile root (`rootDir`), which is the workspace root in a pnpm monorepo. It works identically from the root and from any package directory.
- The subcommand is self-contained so it can run through `pnpm dlx`. It does not run `configureApp`, does not require a sku config file, and does not require sku as a project dependency. Monorepo roots therefore do not need to become sku projects to use it.
- The subcommand creates the file when the workspace root has none. Lint and format run uninvited as part of broader checks, so they never create it; an explicit `configure workspace` command is the user opting in to sku's pnpm policy, so creating the file is part of doing what was asked.
- Bootstrap, not enforcement: the subcommand does not replace lint and format as the enforcement mechanism. It is the reachability fix for a file those commands cannot see. Its `--check` flag gives monorepos the CI gate that package-level lint cannot provide: `pnpm dlx sku configure workspace --check`.
- Check failures direct the user to `sku configure workspace`, never `sku format`. From a package directory, `sku format` cannot fix the workspace root's file, so the lint-style fix instruction would strand users.

### Decision: Logging

Sku logs every mutation as it happens on `sku format`. Examples: `added minimumReleaseAge: 4320 to pnpm-workspace.yaml`, `adopted eslint in publicHoistPattern`, `updated minimumReleaseAge: 1440 → 4320`, `removed duplicate eslint from publicHoistPattern`, and `removed pnpm-plugin-sku from configDependencies`.

No output when the file is already aligned.

The lint check produces no output on success.

### Decision: Docs layout

`site/docs/cli.md` is a high-level overview of the commands only. For `lint`, `format`, `configure` and `configure workspace` it gives a short summary and links to the detailed docs.

The workspace synchronization details live in `site/docs/linting.md`, because lint and format own the sync. That covers the lint check and format write behaviour, failure and info semantics, marker ownership and opt-outs, migration guidance, the `managedWorkspace` option, and `sku configure workspace` (including `--check`, monorepo and `pnpm dlx` usage). The configuration page documents the `managedWorkspace` option itself.

## Risks / Trade-offs

- Default values `strictDepBuilds: true` and `trustPolicy: 'no-downgrade'` are stricter than the old `false` and `'off'`. Existing projects with the old values marked as managed are rewritten by `sku format` and fail `sku lint` until then. Unmarked old values are preserved as user-managed drift. Stricter settings can make installs fail on unreviewed build scripts or trust downgrades. Documented in the changeset.

- Release-day red wave: the first `sku lint` after upgrading fails for every project whose file is missing managed keys, markers, or plugin cleanup. Accepted.
  It is a major. The failure message names the one-command fix (`sku format`). The resulting diff is git-reviewable.
  The same mechanism propagates every future default change, which is the point.
- Silent pins are impossible while a value matches the default. Accepted (see the ownership decision).
  Consumers should track sku's values. Pinning becomes available the moment sku diverges.
- Projects without `sku lint` in CI drift silently. Accepted.
  `sku format` still fixes whenever it runs. The next lint run (local or CI) surfaces the drift.
- Object-setting conflict flip after plugin removal (`allowBuilds` today). Affects only projects that deliberately overrode a sku-owned key. It flips behaviour toward the user's stated intent.
  Documented in the changeset.
- Sync writes to a committed file on `sku format`. Write only when changed and log every change, so the diff is never a surprise.
  This matches the command's existing contract: format's job is to rewrite files.
- Adoption marks a user's hand-added entry that duplicates a sku default. Removal only ever applies to marked entries. Removing the marker (once the value no longer matches a default) or adding the entry again preserves it.
  Documented in the changeset.
- Renovate or other tools may reformat the file, fighting sku's writer. Use `yaml`'s default formatting and keep edits minimal and idempotent.
  If the parsed content is aligned, do not write.
- Removing `configDependencies` leaves lockfile residue until the next install. pnpm prompts users to install after workspace file changes, so sku does not need extra messaging.

## Migration Plan

1. Release sku with the sync as a major (breaking).
   The changeset notes: the new lint check and format write entry points, and the `sku configure workspace` subcommand for monorepo workspace roots. Unconditional enforcement of managed values. Uniform marker ownership (including single-value settings). Lint failure semantics and info advisories. The `configDependencies` migration. Marker removal as the only opt-out (and remove-the-value re-alignment). And that `skuSkipConfigure`/`skuSkipPostInstall` do not gate the sync.
2. On upgrade, the first `sku lint` fails for plugin-era projects.
   Running `sku format` produces the one-time, git-reviewable diff. Sku adds missing settings with markers. Sku adopts matching unmarked values. Sku removes the `configDependencies` entry.
   Sku preserves differing unmarked values as user-managed. Lint logs them as info until the user re-aligns them (edit to match, or remove and let format add them again).
3. Create stops installing `pnpm-plugin-sku`. New projects get the static file only, fully marked, and pass `sku lint` immediately.
4. Deprecate `pnpm-plugin-sku`: release it with a deprecation changeset and README notice, then mark it deprecated on npm (`npm deprecate`). It stays in the monorepo.

Rollback: projects can restore the `configDependencies` entry and pin the previous sku version.

The static keys are harmless alongside the plugin (the plugin's single-value merge is `??=`, so the file wins).

## Open Questions

None. The following are all decided above:

- The lint/format entry points.
- Uniform marker ownership (including single-value settings).
- Lint failure semantics (missing keys, pending adoptions, retired entries, and plugin presence all fail).
- Info-only user-managed drift with the remove-and-re-add re-alignment path.
- Marker removal as the only opt-out.
- The accepted silent-pin trap.
- The quiet postinstall.
