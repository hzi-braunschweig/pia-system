/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

const SHARED_LICENSES_DIR = path.join(__dirname, '../../resources/shared');

/**
 * ENUM for shared license types
 */
export enum LicenseType {
  Apache20 = 'Apache-2.0',
  GPL20 = 'GPL-2.0',
  GPL30 = 'GPL-3.0',
  CC010 = 'CC0-1.0',
  LGPL30 = 'LGPL-3.0',
  LGPL30only = 'LGPL-3.0-only',
}

/**
 * Type guard to check if a license string is a known shared license type.
 */
export function isSharedLicenseType(
  licenseType: string
): licenseType is LicenseType {
  return (Object.values(LicenseType) as string[]).includes(licenseType);
}

/**
 * Maps SPDX license identifiers to their shared template file names.
 * These are standard licenses without custom copyright holders.
 */
const SHARED_LICENSE_FILENAME_MAP: Record<LicenseType, string> = {
  [LicenseType.Apache20]: 'apache-2.0.txt',
  [LicenseType.GPL20]: 'gpl-2.0.txt',
  [LicenseType.GPL30]: 'gpl-3.0.txt',
  [LicenseType.CC010]: 'cc0-1.0.txt',
  [LicenseType.LGPL30]: 'lgpl-3.0.txt',
  [LicenseType.LGPL30only]: 'lgpl-3.0.txt',
};

const SHARED_LICENSE_CACHE_MAP: Map<LicenseType, string> = new Map();

/**
 * Reads and caches the license text for a standard shared license type.
 */
export function getSharedLicense(licenseType: LicenseType): string {
  const cached = SHARED_LICENSE_CACHE_MAP.get(licenseType);
  if (cached) {
    return cached;
  }
  // eslint-disable-next-line security/detect-object-injection
  const fileName = SHARED_LICENSE_FILENAME_MAP[licenseType];
  const sharedTemplatePath = path.join(SHARED_LICENSES_DIR, fileName);
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const licenseText = fs.readFileSync(sharedTemplatePath, 'utf8');
    SHARED_LICENSE_CACHE_MAP.set(licenseType, licenseText);
    return licenseText;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : JSON.stringify(error);
    throw new Error(
      `No shared license file found for ${licenseType}: ${errorMessage}`
    );
  }
}
