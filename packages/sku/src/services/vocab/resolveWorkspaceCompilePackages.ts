import { existsSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';

import { hasErrorCode } from '../../utils/error-guards.js';

const require = createRequire(import.meta.url);

export type WorkspaceCompilePackage = {
  name: string;
  dir: string;
};

const safeRealpath = (targetPath: string): string | null => {
  try {
    return realpathSync(targetPath);
  } catch {
    return null;
  }
};

const findPackageJsonInNodeModules = (
  packageName: string,
  fromDir: string,
): string | null => {
  let currentDir = fromDir;

  while (true) {
    const candidate = join(
      currentDir,
      'node_modules',
      packageName,
      'package.json',
    );
    if (existsSync(candidate)) {
      return candidate;
    }

    const parentDir = dirname(currentDir);
    if (parentDir === currentDir) {
      return null;
    }
    currentDir = parentDir;
  }
};

const resolvePackageDir = (
  packageName: string,
  fromDir: string,
): string | null => {
  try {
    const pkgJsonPath = require.resolve(`${packageName}/package.json`, {
      paths: [fromDir],
    });
    return safeRealpath(dirname(pkgJsonPath));
  } catch (error) {
    if (hasErrorCode(error) && error.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED') {
      const pkgJsonPath = findPackageJsonInNodeModules(packageName, fromDir);
      if (pkgJsonPath) {
        return safeRealpath(dirname(pkgJsonPath));
      }
    }
    return null;
  }
};

const isWithinDir = (targetDir: string, parentDir: string): boolean => {
  const rel = relative(parentDir, targetDir);
  return (
    rel === '' ||
    (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
  );
};

/**
 * Resolves `compilePackages` entries that point to workspace packages outside
 * `projectRoot` and outside `node_modules`.
 *
 * Published packages inside `node_modules` are excluded so Vocab never mutates
 * the package manager store. Directories already inside `projectRoot` are
 * excluded because compiling or validating `projectRoot` already covers them.
 */
export const resolveWorkspaceCompilePackages = ({
  compilePackages,
  projectRoot,
}: {
  compilePackages: string[];
  projectRoot: string;
}): WorkspaceCompilePackage[] => {
  const realProjectRoot = safeRealpath(projectRoot);
  if (!realProjectRoot) {
    return [];
  }

  const seenNames = new Set<string>();
  const seenDirs = new Set<string>();
  const workspacePackages: WorkspaceCompilePackage[] = [];

  for (const packageName of compilePackages) {
    if (packageName === 'sku' || seenNames.has(packageName)) {
      continue;
    }
    seenNames.add(packageName);

    const resolvedDir = resolvePackageDir(packageName, realProjectRoot);
    if (!resolvedDir || seenDirs.has(resolvedDir)) {
      continue;
    }

    const relFromProject = relative(realProjectRoot, resolvedDir);
    if (relFromProject.split(sep).includes('node_modules')) {
      continue;
    }

    if (
      isWithinDir(resolvedDir, realProjectRoot) ||
      isWithinDir(realProjectRoot, resolvedDir)
    ) {
      continue;
    }

    seenDirs.add(resolvedDir);
    workspacePackages.push({ name: packageName, dir: resolvedDir });
  }

  return workspacePackages;
};
