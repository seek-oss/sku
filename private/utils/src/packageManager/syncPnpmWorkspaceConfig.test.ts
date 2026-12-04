import dedent from 'dedent';
import { createFixture } from 'fs-fixture';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from 'vitest';
import { parseDocument } from 'yaml';
import {
  checkPnpmWorkspaceConfig,
  syncPnpmWorkspaceConfig,
} from './syncPnpmWorkspaceConfig.ts';

const workspaceFile = 'pnpm-workspace.yaml';

describe('checkPnpmWorkspaceConfig', () => {
  it('returns silent success when file is missing', async () => {
    await using fixture = await createFixture({});
    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result).toEqual({
      failures: [],
      advisories: [],
    });
  });

  it('returns silent success when workspace config is already aligned', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        packages:
          - site
        allowBuilds:
          '@parcel/watcher': true # [sku_managed]
          '@swc/core': true # [sku_managed]
          core-js-pure: false # [sku_managed]
          esbuild: true # [sku_managed]
          sku: true # [sku_managed]
          unrs-resolver: true # [sku_managed]
        blockExoticSubdeps: true # [sku_managed]
        minimumReleaseAge: 4320 # 3 days [sku_managed]
        minimumReleaseAgeExclude:
          - '@braid-design-system/*' # [sku_managed]
          - '@capsizecss/*' # [sku_managed]
          - '@seek/*' # [sku_managed]
          - '@sku-lib/*' # [sku_managed]
          - '@vanilla-extract/*' # [sku_managed]
          - '@vocab/*' # [sku_managed]
          - braid-design-system # [sku_managed]
          - browserslist-config-seek # [sku_managed]
          - eslint-config-seek # [sku_managed]
          - sku # [sku_managed]
        publicHoistPattern:
          - eslint # [sku_managed]
          - prettier # [sku_managed]
        strictDepBuilds: false # [sku_managed]
        trustPolicy: off # [sku_managed]
        trustPolicyExclude:
          - semver@6.3.1 # [sku_managed]
      `,
    });

    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result).toEqual({
      failures: [],
      advisories: [],
    });
  });

  it('fails when managed settings or entries are missing', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        packages:
          - site
      `,
    });

    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "minimumReleaseAge" is missing, recommended is 4320.',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "allowBuilds" is missing.',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "publicHoistPattern" is missing.',
    );
  });

  it('fails when a marked value differs from default', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        minimumReleaseAge: 1440 # [sku_managed]
        trustPolicy: no-downgrade # [sku_managed]
        allowBuilds:
          '@swc/core': false # [sku_managed]
      `,
    });

    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "minimumReleaseAge" has value 1440, recommended is 4320.',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "trustPolicy" has value no-downgrade, recommended is off.',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "allowBuilds.@swc/core" has value false, recommended is true.',
    );
  });

  it('fails when an unmarked value matches a default (pending adoption)', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        minimumReleaseAge: 4320
        allowBuilds:
          '@swc/core': true
        publicHoistPattern:
          - eslint
      `,
    });

    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "minimumReleaseAge" matches sku\'s default but is missing the "[sku_managed]" marker.',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "allowBuilds.@swc/core" matches sku\'s default but is missing the "[sku_managed]" marker.',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "eslint" in publicHoistPattern matches sku\'s default but is missing the "[sku_managed]" marker.',
    );
  });

  it('fails when a marked entry is retired', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        oldRetiredSetting: 123 # [sku_managed]
        allowBuilds:
          old-retired-build: true # [sku_managed]
        publicHoistPattern:
          - old-retired-hoist # [sku_managed]
      `,
    });

    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "oldRetiredSetting" is marked with "[sku_managed]", but is no longer a sku default.',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "old-retired-build" in allowBuilds is marked with "[sku_managed]", but is no longer a sku default.',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "old-retired-hoist" in publicHoistPattern is marked with "[sku_managed]", but is no longer a sku default.',
    );
  });

  it('fails when a retired setting still holds marked entries', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        oldList:
          - old-entry # [sku_managed]
          - user-entry
        oldMap:
          old-key: true # [sku_managed]
      `,
    });

    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "old-entry" in oldList is marked with "[sku_managed]", but is no longer a sku default.',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "old-key" in oldMap is marked with "[sku_managed]", but is no longer a sku default.',
    );
    expect(result.failures).not.toContain(
      expect.stringContaining('user-entry'),
    );
  });

  it('fails when a managed value carries comments sku would replace', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        # keep off
        strictDepBuilds: false # [sku_managed]
        minimumReleaseAge: 4320 # [sku_managed]
        publicHoistPattern:
          - eslint # [sku_managed] hoisted
      `,
    });

    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "strictDepBuilds" should only carry the comment "# [sku_managed]".',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "minimumReleaseAge" should only carry the comment "# 3 days [sku_managed]".',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "eslint" in publicHoistPattern should only carry the comment "# [sku_managed]".',
    );
  });

  it('fails when pnpm-plugin-sku is present in configDependencies', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        configDependencies:
          pnpm-plugin-sku: ^0.0.3
      `,
    });

    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "pnpm-plugin-sku" is present in configDependencies.',
    );
  });

  it('fails when a setting holds a single value where a collection belongs', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        allowBuilds: esbuild
        publicHoistPattern: eslint
      `,
    });

    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "allowBuilds" should be a map, but is a single value.',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "publicHoistPattern" should be a list, but is a single value.',
    );
  });

  it('fails when a setting holds the wrong collection kind', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        allowBuilds:
          - esbuild
        publicHoistPattern:
          eslint: true
      `,
    });

    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "allowBuilds" should be a map, but is a list.',
    );
    expect(result.failures).toContain(
      'pnpm-workspace.yaml: "publicHoistPattern" should be a list, but is a map.',
    );
  });

  it('logs user-managed drift as info and does not fail', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        minimumReleaseAge: 1440 # user customized
        trustPolicy: no-downgrade # user customized
        allowBuilds:
          '@swc/core': false # user customized
          '@parcel/watcher': true # [sku_managed]
          core-js-pure: false # [sku_managed]
          esbuild: true # [sku_managed]
          sku: true # [sku_managed]
          unrs-resolver: true # [sku_managed]
        blockExoticSubdeps: true # [sku_managed]
        minimumReleaseAgeExclude:
          - '@braid-design-system/*' # [sku_managed]
          - '@capsizecss/*' # [sku_managed]
          - '@seek/*' # [sku_managed]
          - '@sku-lib/*' # [sku_managed]
          - '@vanilla-extract/*' # [sku_managed]
          - '@vocab/*' # [sku_managed]
          - braid-design-system # [sku_managed]
          - browserslist-config-seek # [sku_managed]
          - eslint-config-seek # [sku_managed]
          - sku # [sku_managed]
        publicHoistPattern:
          - eslint # [sku_managed]
          - prettier # [sku_managed]
        strictDepBuilds: false # [sku_managed]
        trustPolicyExclude:
          - semver@6.3.1 # [sku_managed]
      `,
    });

    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result.failures).toEqual([]);
    expect(result.advisories).toContain(
      'pnpm-workspace.yaml: "minimumReleaseAge" has value 1440, recommended is 4320.',
    );
    expect(result.advisories).toContain(
      'pnpm-workspace.yaml: "trustPolicy" has value no-downgrade, recommended is off.',
    );
    expect(result.advisories).toContain(
      'pnpm-workspace.yaml: "allowBuilds.@swc/core" has value false, recommended is true.',
    );
  });

  it('stays silent for user-owned custom entries with no corresponding sku default', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        customSetting: true
        allowBuilds:
          custom-pkg: true
        publicHoistPattern:
          - my-custom-dep
      `,
    });

    const result = await checkPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(result.failures).not.toContain(
      expect.stringContaining('customSetting'),
    );
    expect(result.advisories).not.toContain(
      expect.stringContaining('custom-pkg'),
    );
    expect(result.advisories).not.toContain(
      expect.stringContaining('my-custom-dep'),
    );
  });

  it('throws when the workspace document is not a mapping', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: '- this is not a workspace config map\n',
    });

    await expect(
      checkPnpmWorkspaceConfig({ targetDir: fixture.path }),
    ).rejects.toThrow('pnpm-workspace.yaml must contain a YAML mapping');
  });

  it('throws when the workspace document has YAML parse errors', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: 'packages: [\n',
    });

    await expect(
      checkPnpmWorkspaceConfig({ targetDir: fixture.path }),
    ).rejects.toThrow(/pnpm-workspace\.yaml is invalid/);
  });
});

describe('syncPnpmWorkspaceConfig', () => {
  let logSpy: MockInstance<typeof console.log>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('leaves missing file untouched when create is false', async () => {
    await using fixture = await createFixture({});
    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    expect(await fixture.exists(workspaceFile)).toBe(false);
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('does not overwrite a non-map workspace document', async () => {
    const original = '- this is not a workspace config map\n';
    await using fixture = await createFixture({ [workspaceFile]: original });

    await expect(
      syncPnpmWorkspaceConfig({ targetDir: fixture.path }),
    ).rejects.toThrow('pnpm-workspace.yaml must contain a YAML mapping');
    expect(await fixture.readFile(workspaceFile, 'utf8')).toBe(original);
  });

  it('does not overwrite a document with YAML parse errors', async () => {
    const original = 'packages: [\n';
    await using fixture = await createFixture({ [workspaceFile]: original });

    await expect(
      syncPnpmWorkspaceConfig({ targetDir: fixture.path }),
    ).rejects.toThrow(/pnpm-workspace\.yaml is invalid/);
    expect(await fixture.readFile(workspaceFile, 'utf8')).toBe(original);
  });

  it('creates file with all default settings and markers when create is true', async () => {
    await using fixture = await createFixture({});
    await syncPnpmWorkspaceConfig({ targetDir: fixture.path, create: true });

    expect(await fixture.exists(workspaceFile)).toBe(true);

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('minimumReleaseAge: 4320 # 3 days [sku_managed]');
    expect(content).toContain('semver@6.3.1 # [sku_managed]');
    expect(content).toContain('blockExoticSubdeps: true # [sku_managed]');
    expect(content).toContain('trustPolicy: off # [sku_managed]');
    expect(content).not.toContain('configDependencies');
    expect(logSpy).toHaveBeenCalledWith('created pnpm-workspace.yaml');
  });

  it('adds missing settings, object keys, and array entries with markers', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        packages:
          - site
        allowBuilds:
          '@swc/core': true # [sku_managed]
        publicHoistPattern:
          - eslint # [sku_managed]
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('packages:');
    expect(content).toContain('minimumReleaseAge: 4320 # 3 days [sku_managed]');
    expect(content).toContain('blockExoticSubdeps: true # [sku_managed]');
    expect(content).toContain('"@parcel/watcher": true # [sku_managed]');
    expect(content).toContain('prettier # [sku_managed]');

    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'pnpm-workspace.yaml: added minimumReleaseAge: 4320',
      ),
    );
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'pnpm-workspace.yaml: added prettier to publicHoistPattern',
      ),
    );
  });

  it('overwrites marked values in both directions', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        minimumReleaseAge: 1440 # [sku_managed]
        trustPolicy: no-downgrade # [sku_managed]
        allowBuilds:
          '@swc/core': false # [sku_managed]
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('minimumReleaseAge: 4320 # 3 days [sku_managed]');
    expect(content).toContain('trustPolicy: off # [sku_managed]');
    expect(content).toContain("'@swc/core': true # [sku_managed]");

    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'pnpm-workspace.yaml: updated minimumReleaseAge: 1440 → 4320',
      ),
    );
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'pnpm-workspace.yaml: updated trustPolicy: no-downgrade → off',
      ),
    );
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'pnpm-workspace.yaml: updated allowBuilds.@swc/core: false → true',
      ),
    );
  });

  it('uniform ownership: preserves unmarked single-value and object overrides', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        minimumReleaseAge: 1440 # custom override
        trustPolicy: no-downgrade # custom override
        allowBuilds:
          '@swc/core': false # custom override
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('minimumReleaseAge: 1440 # custom override');
    expect(content).toContain('trustPolicy: no-downgrade # custom override');
    expect(content).toContain("'@swc/core': false # custom override");
    expect(logSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('updated minimumReleaseAge'),
    );
    expect(logSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('updated trustPolicy'),
    );
    expect(logSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('updated allowBuilds.@swc/core'),
    );
  });

  it('entry-level ownership: leaves entries sku does not manage in place', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        allowBuilds:
          my-custom-package: true
        publicHoistPattern:
          - my-hoisted-dep
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('my-custom-package: true');
    expect(content).toContain('my-hoisted-dep');
  });

  it('removes retired marked entries and preserves unmarked retired entries', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        oldRetiredSetting: 123 # [sku_managed]
        customSetting: true
        allowBuilds:
          old-retired-build: true # [sku_managed]
        publicHoistPattern:
          - old-retired-hoist
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).not.toContain('oldRetiredSetting');
    expect(content).toContain('customSetting: true');
    expect(content).not.toContain('old-retired-build');
    expect(content).toContain('old-retired-hoist');
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'pnpm-workspace.yaml: removed retired entry oldRetiredSetting',
      ),
    );
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'pnpm-workspace.yaml: removed retired entry allowBuilds.old-retired-build',
      ),
    );
  });

  it('adoption: unmarked default-matching entries are adopted on sync', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        minimumReleaseAge: 4320
        allowBuilds:
          '@swc/core': true
        publicHoistPattern:
          - eslint
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('minimumReleaseAge: 4320 # 3 days [sku_managed]');
    expect(content).toContain("'@swc/core': true # [sku_managed]");
    expect(content).toContain('eslint # [sku_managed]');
  });

  it('only treats the bracketed marker as sku ownership', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        allowBuilds:
          old-retired-build: true # not sku_managed
        publicHoistPattern:
          - old-retired-hoist # not sku_managed
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('old-retired-build: true # not sku_managed');
    expect(content).toContain('old-retired-hoist # not sku_managed');
  });

  it('recognises the marker anywhere in a comment', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        allowBuilds:
          old-retired-build: true # [sku_managed] added in v14
        publicHoistPattern:
          - old-retired-hoist # [sku_managed] added in v14
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).not.toContain('old-retired-build');
    expect(content).not.toContain('old-retired-hoist');
  });

  it('preserves an unmarked duplicate over a marked retired entry', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        publicHoistPattern:
          - old-retired-entry # [sku_managed]
          - old-retired-entry # keep this entry
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('old-retired-entry # keep this entry');
    expect(content).not.toContain('old-retired-entry # [sku_managed]');
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'pnpm-workspace.yaml: removed duplicate old-retired-entry from publicHoistPattern',
      ),
    );
  });

  it('replaces comments on adopted managed entries', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        # Top level workspace comment
        packages:
          - site # comment on packages
        # comment before minimumReleaseAge
        minimumReleaseAge: 4320 # critical for security
        allowBuilds:
          # comment before allowBuilds entry
          '@parcel/watcher':
            # comment before value
            true
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const expectedHead = dedent`
      # Top level workspace comment
      packages:
        - site # comment on packages
      minimumReleaseAge: 4320 # 3 days [sku_managed]
      allowBuilds:
        # comment before allowBuilds entry
        '@parcel/watcher': true # [sku_managed]
    `;

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content.slice(0, expectedHead.length)).toBe(expectedHead);
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'pnpm-workspace.yaml: adopted minimumReleaseAge: 4320',
      ),
    );
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'pnpm-workspace.yaml: adopted allowBuilds.@parcel/watcher: true',
      ),
    );
  });

  it('plugin migration: preserves other plugins in configDependencies', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        configDependencies:
          other-plugin: ^1.0.0
          pnpm-plugin-sku: 0.0.3+sha512-test
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('configDependencies:');
    expect(content).toContain('other-plugin: ^1.0.0');
    expect(content).not.toContain('pnpm-plugin-sku');
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'pnpm-workspace.yaml: removed pnpm-plugin-sku from configDependencies',
      ),
    );
  });

  it('plugin migration: removes every duplicate sequence entry', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        configDependencies:
          - pnpm-plugin-sku
          - other-plugin
          - pnpm-plugin-sku
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).not.toContain('pnpm-plugin-sku');
    expect(content).toContain('other-plugin');
  });

  it('preserves an empty configDependencies key without the sku plugin', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: 'configDependencies: {}\n',
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('configDependencies: {}');
  });

  it('unions and dedupes array settings', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        publicHoistPattern:
          - eslint
          - eslint
          - my-dep
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    const doc = parseDocument(content);
    const items = (doc.toJS() as any).publicHoistPattern;

    expect(items).toEqual(['eslint', 'my-dep', 'prettier']);
  });

  it('normalises a single value into a one-entry list', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: 'publicHoistPattern: eslint\n',
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('- eslint # [sku_managed]');
    expect(content).toContain('- prettier # [sku_managed]');

    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        'pnpm-workspace.yaml: normalised publicHoistPattern',
      ),
    );
  });

  it('preserves comments and ownership when normalising custom entries', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: 'publicHoistPattern: my-dep # needed for legacy\n',
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('- my-dep # needed for legacy');
  });

  it('leaves non-string values and wrong collection kinds untouched', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        allowBuilds: esbuild
        minimumReleaseAgeExclude:
          sku: true
        publicHoistPattern: 5
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).toContain('allowBuilds: esbuild');
    expect(content).toContain('sku: true');
    expect(content).toContain('publicHoistPattern: 5');
    expect(logSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('normalised'),
    );
  });

  it('removes marked entries from settings sku no longer recommends', async () => {
    await using fixture = await createFixture({
      [workspaceFile]: dedent`
        oldList:
          - old-entry # [sku_managed]
          - user-entry
        oldMap:
          old-key: true # [sku_managed]
        emptyList: []
      `,
    });

    await syncPnpmWorkspaceConfig({ targetDir: fixture.path });

    const content = await fixture.readFile(workspaceFile, 'utf8');
    expect(content).not.toContain('old-entry');
    expect(content).toContain('- user-entry');
    expect(content).not.toContain('oldMap');
    expect(content).toContain('emptyList: []');
    expect(logSpy).toHaveBeenCalledWith(
      'pnpm-workspace.yaml: removed retired entry old-entry from oldList',
    );
    expect(logSpy).toHaveBeenCalledWith(
      'pnpm-workspace.yaml: removed retired entry oldMap.old-key',
    );
    expect(logSpy).toHaveBeenCalledWith(
      'pnpm-workspace.yaml: removed retired setting oldMap',
    );
  });
});

describe('check and sync agreement', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const scenarios: Array<{
    name: string;
    edit: (aligned: string) => string;
    aligned: boolean;
  }> = [
    { name: 'an aligned file', edit: (aligned) => aligned, aligned: true },
    {
      name: 'user-managed drift',
      edit: (aligned) =>
        aligned.replace(
          'trustPolicy: off # [sku_managed]',
          'trustPolicy: no-downgrade # mine',
        ),
      aligned: true,
    },
    {
      name: 'a leading comment on a managed top-level key',
      edit: (aligned) =>
        aligned.replace('strictDepBuilds', '# keep off\nstrictDepBuilds'),
      aligned: false,
    },
    {
      name: 'a managed value missing its explanatory comment',
      edit: (aligned) =>
        aligned.replace('# 3 days [sku_managed]', '# [sku_managed]'),
      aligned: false,
    },
    {
      name: 'extra text after the marker on a managed array entry',
      edit: (aligned) =>
        aligned.replace(
          '- eslint # [sku_managed]',
          '- eslint # [sku_managed] hoisted',
        ),
      aligned: false,
    },
    {
      name: 'a marked entry in a retired setting',
      edit: (aligned) => `${aligned}oldList:\n  - old-entry # [sku_managed]\n`,
      aligned: false,
    },
  ];

  it.each(scenarios)(
    'lint passes exactly when format leaves the file unchanged: $name',
    async ({ edit, aligned }) => {
      await using fixture = await createFixture({});
      await syncPnpmWorkspaceConfig({ targetDir: fixture.path, create: true });
      const content = edit(await fixture.readFile(workspaceFile, 'utf8'));
      await fixture.writeFile(workspaceFile, content);

      const { failures } = await checkPnpmWorkspaceConfig({
        targetDir: fixture.path,
      });
      await syncPnpmWorkspaceConfig({ targetDir: fixture.path });
      const synced = await fixture.readFile(workspaceFile, 'utf8');

      expect({
        lintPasses: failures.length === 0,
        formatUnchanged: synced === content,
      }).toEqual({ lintPasses: aligned, formatUnchanged: aligned });
    },
  );
});
