/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { execSync } from 'node:child_process';
import * as path from 'node:path';
import { PackageInfo } from '../model';
import { detectMonorepoContext, MonorepoContext } from './monorepoContext';
import {
  cleanupRecursiveOutput,
  parseConcatenatedJson,
  parsePnpmLicensesOutput,
  PnpmLicensesOutput,
} from './pnpmOutputParser';

const BYTES_PER_KB = 1024;
const KB_PER_MB = 1024;
const MEGABYTES_TO_BYTES = BYTES_PER_KB * KB_PER_MB;
const MAX_BUFFER_MB = 50;

/**
 * Options for reading pnpm licenses.
 */
export interface PnpmReaderOptions {
  readonly prodOnly?: boolean;
}

function shouldReadFromPackageDirectory(
  context: MonorepoContext,
  rootDir: string
): boolean {
  return (
    !!context.filterName &&
    !context.sharedWorkspaceLockfile &&
    !!context.workspaceRoot &&
    path.resolve(rootDir) !== context.workspaceRoot
  );
}

function shouldReadAllWorkspacePackages(
  context: MonorepoContext,
  rootDir: string
): boolean {
  return (
    !!context.workspaceRoot &&
    path.resolve(rootDir) === context.workspaceRoot &&
    !context.sharedWorkspaceLockfile
  );
}

function buildLicenseArgs(
  options: PnpmReaderOptions,
  filterName: string | null
): string[] {
  const args = ['licenses', 'list', '--json'];
  if (options.prodOnly) {
    args.push('--prod');
  }
  if (filterName) {
    args.push('--filter', filterName);
  }
  return args;
}

function formatPnpmCommandError(
  error: unknown,
  command: string,
  cwd: string
): Error {
  const details: string[] = [
    'Failed to read pnpm licenses.',
    `Command: ${command}`,
    `Working directory: ${cwd}`,
  ];

  const message =
    error instanceof Error ? error.message : JSON.stringify(error);
  details.push(`Error: ${message}`);

  if (error && typeof error === 'object') {
    const execError = error as {
      status?: number;
      stdout?: string;
      stderr?: string;
    };
    if (execError.status !== undefined) {
      details.push(`Exit code: ${String(execError.status)}`);
    }
    if (execError.stdout) {
      details.push(`Stdout: ${String(execError.stdout)}`);
    }
    if (execError.stderr) {
      details.push(`Stderr: ${String(execError.stderr)}`);
    }
  }

  return new Error(details.join('\n'));
}

function runLicenseCommand(execRoot: string, args: string[]): PackageInfo[] {
  const command = `pnpm ${args.join(' ')}`;
  try {
    const output = execSync(command, {
      cwd: execRoot,
      encoding: 'utf8',
      maxBuffer: MAX_BUFFER_MB * MEGABYTES_TO_BYTES,
    });

    const data = JSON.parse(output) as PnpmLicensesOutput;
    return parsePnpmLicensesOutput(data);
  } catch (error) {
    throw formatPnpmCommandError(error, command, execRoot);
  }
}

/**
 * Reads license information for all dependencies using pnpm licenses command.
 */
export async function readPnpmLicenses(
  rootDir: string,
  options: PnpmReaderOptions = {}
): Promise<PackageInfo[]> {
  const context = await detectMonorepoContext(rootDir);
  const execRoot = context.workspaceRoot ?? rootDir;

  if (shouldReadFromPackageDirectory(context, rootDir)) {
    return readPnpmLicensesFromDirectory(path.resolve(rootDir), options);
  }

  if (shouldReadAllWorkspacePackages(context, rootDir)) {
    return readPnpmLicensesFromAllWorkspacePackages(
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- context.workspaceRoot is defined here due to shouldReadAllWorkspacePackages
      context.workspaceRoot!,
      options
    );
  }

  const args = buildLicenseArgs(options, context.filterName);
  return runLicenseCommand(execRoot, args);
}

/**
 * Reads licenses from a single directory.
 */
function readPnpmLicensesFromDirectory(
  dir: string,
  options: PnpmReaderOptions
): PackageInfo[] {
  const args = buildLicenseArgs(options, null);
  return runLicenseCommand(dir, args);
}

/**
 * Reads licenses from all workspace packages using recursive exec.
 * Parses multiple JSON outputs and merges them.
 * Note: We need to run both commands because -w ignores -r:
 * 1. pnpm licenses list (for the root workspace package)
 * 2. pnpm -r exec pnpm licenses list (for all workspace packages)
 */
function readPnpmLicensesFromAllWorkspacePackages(
  workspaceRoot: string,
  options: PnpmReaderOptions
): PackageInfo[] {
  const allLicenses = new Map<string, PackageInfo>();
  const rootPackages = collectRootWorkspaceLicenses(workspaceRoot, options);
  mergePackageInfos(allLicenses, rootPackages);

  const workspacePackages = collectRecursiveWorkspaceLicenses(
    workspaceRoot,
    options
  );
  mergePackageInfos(allLicenses, workspacePackages);

  return Array.from(allLicenses.values());
}

function collectRootWorkspaceLicenses(
  workspaceRoot: string,
  options: PnpmReaderOptions
): PackageInfo[] {
  try {
    const args = buildLicenseArgs(options, null);
    return runLicenseCommand(workspaceRoot, args);
  } catch (error) {
    console.warn(
      `Skipping root workspace license collection: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
    return [];
  }
}

function collectRecursiveWorkspaceLicenses(
  workspaceRoot: string,
  options: PnpmReaderOptions
): PackageInfo[] {
  const args = ['-r', 'exec', 'pnpm', ...buildLicenseArgs(options, null)];
  const command = `pnpm ${args.join(' ')}`;

  try {
    const output = execSync(command, {
      cwd: workspaceRoot,
      encoding: 'utf8',
      maxBuffer: MAX_BUFFER_MB * MEGABYTES_TO_BYTES,
    });

    const cleanedOutput = cleanupRecursiveOutput(output);
    if (!cleanedOutput) {
      return [];
    }

    const jsonArray = parseConcatenatedJson(cleanedOutput);
    return jsonArray.flatMap((data) => parsePnpmLicensesOutput(data));
  } catch (error) {
    throw formatPnpmCommandError(error, command, workspaceRoot);
  }
}

function mergePackageInfos(
  target: Map<string, PackageInfo>,
  packages: PackageInfo[]
): void {
  for (const pkg of packages) {
    const key = `${pkg.name}@${pkg.version}`;
    const existing = target.get(key);
    if (!existing || (pkg.path && !existing.path)) {
      target.set(key, pkg);
    }
  }
}
