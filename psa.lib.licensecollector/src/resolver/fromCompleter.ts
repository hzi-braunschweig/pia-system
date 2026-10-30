/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { LICENSE_NOT_FOUND, PackageInfo } from '../model';
import { getSharedLicense, isSharedLicenseType } from './sharedLicense';
import { markPackageUsed } from './usageTracking';

const RESOURCES_DIR = path.join(__dirname, '../../resources/packages');

function isFileNotFoundError(error: unknown): boolean {
  return (
    !!error &&
    typeof error === 'object' &&
    'code' in error &&
    (error as NodeJS.ErrnoException).code === 'ENOENT'
  );
}

/**
 * Resolves license text from file-based completer.
 *
 * Resolution order:
 * 1. Package-specific file: resources/packages/{packageName}.txt
 * 2. Shared template: resources/shared/{license-type}.txt (for standard licenses)
 *
 * Files can be symlinks to templates for reuse.
 */
export async function resolveFromCompleter(
  packageInfo: PackageInfo
): Promise<string> {
  // Strategy 1: Try package-specific license file
  const packageFilePath = path.join(RESOURCES_DIR, `${packageInfo.name}.txt`);

  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const licenseText = await fs.readFile(packageFilePath, 'utf8');

    // Track that this package-specific file was used
    markPackageUsed(packageInfo.name);

    return licenseText;
  } catch (error) {
    if (!isFileNotFoundError(error)) {
      throw new Error(
        `Failed to read license file for ${packageInfo.name}: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  // Strategy 2: Try shared license template for standard licenses
  if (isSharedLicenseType(packageInfo.license)) {
    return getSharedLicense(packageInfo.license);
  }

  return LICENSE_NOT_FOUND;
}
