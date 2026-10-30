/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { PackageInfo } from '../model';

/**
 * Structure of a single package entry in pnpm licenses output.
 */
export interface PnpmPackageEntry {
  readonly name: string;
  readonly versions: (string | null)[];
  readonly paths: string[];
  readonly license?: string;
  readonly homepage?: string;
  readonly author?: string;
  readonly description?: string;
}

/**
 * Structure of pnpm licenses JSON output, grouped by license type.
 */
export type PnpmLicensesOutput = Record<string, PnpmPackageEntry[]>;

/**
 * Parses pnpm licenses output into PackageInfo array.
 */
export function parsePnpmLicensesOutput(
  data: PnpmLicensesOutput
): PackageInfo[] {
  const result: PackageInfo[] = [];

  // The output is grouped by license type, e.g. { "MIT": [...], "Apache-2.0": [...] }
  for (const [licenseType, packages] of Object.entries(data)) {
    if (!Array.isArray(packages)) {
      continue;
    }

    for (const pkg of packages) {
      if (
        !pkg.name ||
        pkg.versions.length === 0 ||
        (pkg.versions.length === 1 && pkg.versions[0] === null)
      ) {
        continue;
      }

      // A package can have multiple versions, create an entry for the latest version
      const pkgPath = pkg.paths.at(-1);
      const version = pkg.versions.at(-1);
      if (!pkgPath || !version) {
        throw new Error('Invalid package data: ' + JSON.stringify(pkg));
      }
      result.push({
        name: pkg.name,
        version: version,
        license: licenseType,
        website: pkg.homepage,
        path: pkgPath,
      });
    }
  }

  return result;
}

/**
 * Cleans up recursive pnpm exec output by removing "No licenses" messages.
 */
export function cleanupRecursiveOutput(output: string): string {
  const trimmedOutput = output.trim();
  if (!trimmedOutput) {
    return '';
  }

  return trimmedOutput
    .split('\n')
    .filter((line) => !line.includes('No licenses in packages found'))
    .join('\n');
}

/**
 * Parses concatenated JSON objects from pnpm -r exec output.
 * The output contains multiple JSON objects separated by newlines.
 */
export function parseConcatenatedJson(output: string): PnpmLicensesOutput[] {
  const arrayStr = `[${output.replaceAll('}\n{', '},{')}]`;

  try {
    return JSON.parse(arrayStr) as PnpmLicensesOutput[];
  } catch (error) {
    throw new Error(
      `Failed to parse concatenated JSON objects: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}
