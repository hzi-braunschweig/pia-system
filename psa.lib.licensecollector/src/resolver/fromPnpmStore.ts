/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { LICENSE_NOT_FOUND, PackageInfo } from '../model';
import { validateLicenseText } from '../validation/licenseTextValidator';

const LICENSE_FILENAME_PATTERNS = [
  /^LICENSE$/i, // LICENSE
  /^LICENSE[.-]/i, // LICENSE-MIT, LICENSE.txt, etc.
  /^LICENCE$/i, // LICENCE (UK spelling)
  /^LICENCE[.-]/i, // LICENCE-MIT, LICENCE.txt, etc.
  /^COPYING$/i, // COPYING
  /^COPYING[.-]/i, // COPYING.txt, etc.
  /^README$/i, // README (last resort)
  /^README[.-]/i, // README.md, README.txt, etc.
] as const;

export async function resolveFromPnpmStore(
  packageInfo: PackageInfo
): Promise<string> {
  // If we have a direct path from pnpm, use it
  if (!packageInfo.path) {
    throw new Error(
      'pnpm licenses did not find a path for ' + JSON.stringify(packageInfo)
    );
  }
  try {
    const licenseFiles = await findAllLicenseFiles(packageInfo.path);
    const validLicense = await findBestLicenseFile(
      licenseFiles,
      packageInfo.license,
      packageInfo.name,
      packageInfo.version
    );
    if (validLicense) {
      return validLicense;
    }
    return LICENSE_NOT_FOUND;
  } catch (error) {
    console.error(
      `Error while resolving license paths for ${packageInfo.name}@${packageInfo.version}`,
      error
    );
    return LICENSE_NOT_FOUND;
  }
}

/**
 * Reads all candidate license files and returns the best one based on validity.
 * Prefers valid license texts over invalid ones, and license files over READMEs.
 */
async function findBestLicenseFile(
  licenseFilePaths: string[],
  licenseType: string,
  packageName: string,
  packageVersion: string
): Promise<string | null> {
  for (const filePath of licenseFilePaths) {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const content = await fs
      .readFile(filePath, 'utf8')
      .catch((error: Error) => {
        console.warn(
          `Failed to read potential license file "${filePath}": ${error.message}`
        );
        return null;
      });
    if (!content) {
      continue;
    }

    if (
      validateLicenseText(content, licenseType, packageName, packageVersion)
    ) {
      return content;
    }
  }

  // If no valid license found, return null
  return null;
}

/**
 * Finds ALL potential license files in a directory, in precedence order.
 * Returns all matches, not just the first one, so we can validate each.
 */
async function findAllLicenseFiles(dir: string): Promise<string[]> {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const files = entries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name);

    // Match license-checker's precedence order, but collect ALL matches
    const licenseFiles: string[] = [];

    // Collect all matching files in precedence order
    for (const pattern of LICENSE_FILENAME_PATTERNS) {
      const matches = files.filter((filename) => {
        const basename = path.basename(filename, path.extname(filename));
        return pattern.test(basename) || pattern.test(filename);
      });

      // Add all matches for this pattern
      for (const match of matches) {
        licenseFiles.push(path.join(dir, match));
      }
    }

    return licenseFiles;
  } catch (error) {
    console.warn(
      `Failed to scan directory "${dir}" for license files: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
    return [];
  }
}
