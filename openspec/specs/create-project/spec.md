# Create Project

## Purpose

How `sku create` installs dependencies, runs format, and how integration tests validate created projects.

## Requirements

### Requirement: Default sku install from registry

When creating a project without a test override, create SHALL install the `sku` dependency using an unversioned specifier so the package manager resolves it from the registry as it does for end users.

#### Scenario: No override set

- **WHEN** a user runs create and `SKU_CREATE_SKU_SPECIFIER` is unset
- **THEN** create installs `sku` without a `link:` or `file:` specifier

### Requirement: Test-only sku specifier override

Create SHALL support an internal environment variable `SKU_CREATE_SKU_SPECIFIER` whose value is a full dependency specifier for `sku`. When set, create MUST install sku using that specifier as-is (no copy or path normalisation in create). When unset, create MUST install unversioned `sku`.

Create integration tests MUST pin this commit’s sku with `sku@link:<absolute-path-to-packages/sku>`. They MUST NOT pack sku and MUST NOT install a `file:` tarball for that purpose. Packing rewrites `workspace:` ranges to local semver that may not exist on the registry yet (for example on a changesets release branch), and it is slower and heavier than `link:`.

#### Scenario: Override installs linked local sku

- **WHEN** `SKU_CREATE_SKU_SPECIFIER` is set to a valid `sku@link:<absolute-path-to-packages/sku>`
- **THEN** the new project’s installed `sku` dependency resolves from that specifier
- **AND** installation MUST NOT rely on parent workspace `linkWorkspacePackages` or `workspace:*` to resolve sku
- **AND** installation MUST NOT require packing sku or fetching sku’s workspace dependencies from the registry

#### Scenario: Nested project workspace does not block override

- **WHEN** create writes a `pnpm-workspace.yaml` inside the new project
- **AND** `SKU_CREATE_SKU_SPECIFIER` is set to an absolute `sku@link:…` specifier
- **THEN** sku still installs from that link specifier

### Requirement: Format is soft by default

After installing dependencies, create SHALL run `sku format` on the new project. A non-zero format exit or inability to run format MUST NOT fail create: create MUST warn with failure-style messaging (MUST NOT describe exit code `1` as “warnings”) and MUST still be allowed to report the project as created.

#### Scenario: Format failure does not fail create

- **WHEN** `sku format` fails during create
- **THEN** create does not fail solely because of that format failure
- **AND** create warns with failure-style messaging (not “completed with warnings”)
- **AND** create may still report the project as created

### Requirement: Create integration tests validate via lint

After a successful create in integration tests that use the sku specifier override, the harness MUST run the new project’s lint step. It MUST pass.

#### Scenario: Post-create lint passes

- **WHEN** create finishes successfully for a project under the sku-create integration suite
- **AND** the suite uses `SKU_CREATE_SKU_SPECIFIER` to install linked local sku
- **THEN** running the new project’s lint step succeeds

### Requirement: No reliance on install hooks

Create MUST NOT rely on a sku lifecycle hook at install time to configure the
new project. The `sku format` run after install is the sole configurator of
newly created projects.

#### Scenario: New project is configured after create

- **WHEN** `sku create` completes successfully, including the `sku format`
  run after install
- **THEN** the new project contains sku's generated configuration files
  (including `tsconfig.json`, `eslint.config.mjs`, and `.prettierrc`)

#### Scenario: Format failure leaves configuration to the first command

- **WHEN** the `sku format` run after install fails or cannot execute
- **THEN** create still reports the project as created
- **AND** the project's generated configuration files are written on the next
  sku command that runs configure

### Requirement: Created pnpm projects get static workspace settings

When creating a pnpm project, create SHALL write the project's `pnpm-workspace.yaml` by running the same sync that `sku format` uses. Create permits file creation, because scaffolding a new project is an explicit opt-in. Create writes the file before dependency installation.

Create MUST NOT maintain its own workspace-file writer. Create and `sku format` share one writer, so they produce the same output by construction.

Writing the file before install ensures sku's settings apply to the first install. It also marks the project as its own workspace root.

#### Scenario: New project file matches sync output

- **WHEN** a user creates a new pnpm project
- **AND** `sku lint` subsequently runs in that project
- **THEN** the pnpm workspace check passes, finding `pnpm-workspace.yaml` already aligned

### Requirement: Create does not install a pnpm config dependency

Create MUST NOT install `pnpm-plugin-sku` (or any pnpm config dependency) into new projects.

Create MUST NOT gate any install step on the project's pnpm version.

#### Scenario: No config dependency in a new project

- **WHEN** a user creates a new pnpm project
- **THEN** the generated `pnpm-workspace.yaml` contains no `configDependencies` entry
- **AND** the install step runs identically regardless of the installed pnpm version
