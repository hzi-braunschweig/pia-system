/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { existsSync } from 'node:fs';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

/**
 * Context information about the pnpm monorepo structure.
 */
export interface MonorepoContext {
  readonly workspaceRoot: string | null;
  readonly filterName: string | null;
  readonly sharedWorkspaceLockfile: boolean;
}

/**
 * Detects monorepo context by finding pnpm-workspace.yaml and reading its settings.
 */
export async function detectMonorepoContext(
  rootDir: string
): Promise<MonorepoContext> {
  const workspaceRoot = findWorkspaceRoot(rootDir);

  if (!workspaceRoot) {
    return {
      workspaceRoot: null,
      filterName: null,
      sharedWorkspaceLockfile: true,
    };
  }

  const sharedWorkspaceLockfile = await readSharedWorkspaceLockfileSetting(
    workspaceRoot
  );

  // If rootDir is the workspace root, no filter needed
  if (path.resolve(rootDir) === workspaceRoot) {
    return { workspaceRoot, filterName: null, sharedWorkspaceLockfile };
  }

  // Read package.json from rootDir to get the package name for filtering
  const packageJsonPath = path.join(rootDir, 'package.json');
  const filterName = await readPackageName(packageJsonPath);

  return {
    workspaceRoot,
    filterName,
    sharedWorkspaceLockfile,
  };
}

function findWorkspaceRoot(startDir: string): string | null {
  let currentDir = path.resolve(startDir);
  const maxDepth = 10;

  for (let i = 0; i < maxDepth; i++) {
    const workspaceFile = path.join(currentDir, 'pnpm-workspace.yaml');
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    if (existsSync(workspaceFile)) {
      return currentDir;
    }
    const parent = path.dirname(currentDir);
    if (parent === currentDir) {
      break; // Reached filesystem root
    }
    currentDir = parent;
  }

  return null;
}

async function readSharedWorkspaceLockfileSetting(
  workspaceRoot: string
): Promise<boolean> {
  const workspaceFile = path.join(workspaceRoot, 'pnpm-workspace.yaml');
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  const workspaceContent = await fs
    .readFile(workspaceFile, 'utf8')
    .catch((error: Error) => {
      console.warn(
        `Warning: Could not read workspace file ${workspaceFile}: ${error.message}`
      );
      return null;
    });
  if (!workspaceContent) {
    return true;
  }
  // Simple check for sharedWorkspaceLockfile: false
  // This regex matches "sharedWorkspaceLockfile: false" (case-insensitive, with optional whitespace)
  const match = workspaceContent.match(/sharedWorkspaceLockfile\s*:\s*false/gi);
  // If match found, setting is false; otherwise default to true
  return match === null;
}

async function readPackageName(
  packageJsonPath: string
): Promise<string | null> {
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  if (!existsSync(packageJsonPath)) {
    return null;
  }

  const packageJson = JSON.parse(
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    await fs.readFile(packageJsonPath, 'utf8').catch((error: Error) => {
      console.warn(
        `Warning: Could not read package.json ${packageJsonPath}: ${error.message}`
      );
      return '{}';
    })
  ) as {
    name?: string;
  };
  return packageJson.name ?? null;
}
