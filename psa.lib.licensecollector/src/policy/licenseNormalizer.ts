/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import spdxCorrect from 'spdx-correct';
import { PackageInfo } from '../model';

/**
 * Package-specific license overrides for known incorrect metadata.
 * Maps (package name pattern, reported license) to the correct license.
 */
const PACKAGE_LICENSE_OVERRIDES: {
  packagePattern: string | RegExp;
  reportedLicense: string;
  correctLicense: string;
  reason?: string;
}[] = [
  {
    packagePattern: /^@ngx-translate\//,
    reportedLicense: 'SEE LICENSE IN LICENSE',
    correctLicense: 'MIT',
    reason: 'https://github.com/ngx-translate/core/issues/1443',
  },
  {
    packagePattern: 'khroma',
    reportedLicense: 'Unknown',
    correctLicense: 'MIT',
    reason: 'package.json missing license field, but has MIT license file',
  },
  {
    packagePattern: 'ansi',
    reportedLicense: 'Unknown',
    correctLicense: 'MIT',
    reason: 'package.json missing license field, but has MIT license file',
  },
  {
    packagePattern: '@capacitor/synapse',
    reportedLicense: 'ISC',
    correctLicense: 'MIT',
    reason: 'package.json has ISC but LICENSE.md contains MIT license text',
  },
  {
    packagePattern: 'backport',
    reportedLicense: 'MIT',
    correctLicense: 'Apache-2.0',
    reason:
      'package.json has MIT but LICENSE.txt contains Apache-2.0 license text',
  },
  {
    packagePattern: 'email-validator',
    reportedLicense: 'MIT',
    correctLicense: 'Unlicense',
    reason: 'package.json has MIT but LICENSE contains Unlicense license text',
  },
  {
    packagePattern: '@npmcli/redact',
    reportedLicense: 'ISC',
    correctLicense: 'MIT',
    reason: 'package.json has ISC but LICENSE contains MIT license text',
  },
];

/**
 * Normalizes and corrects license identifiers.
 *
 * Steps:
 * 1. Check package-specific overrides
 * 2. Use spdx-correct to normalize the license string
 * 3. Return original if spdx-correct returns null
 */
export function normalizeLicense(packageInfo: PackageInfo): string {
  const license = packageInfo.license;
  const packageName = packageInfo.name;

  // Check package-specific overrides first
  const overrideResult = PACKAGE_LICENSE_OVERRIDES.find(
    (override) =>
      override.reportedLicense === license &&
      (typeof override.packagePattern === 'string'
        ? override.packagePattern === packageName
        : override.packagePattern.test(packageName))
  );
  if (overrideResult) {
    return overrideResult.correctLicense;
  }

  // Use spdx-correct to normalize the license (disable upgrade to avoid GPL-3.0 -> GPL-3.0-or-later)
  const corrected = spdxCorrect(license, { upgrade: false });
  if (corrected) {
    return corrected;
  }

  // Return original if spdx-correct can't normalize it
  return license;
}
