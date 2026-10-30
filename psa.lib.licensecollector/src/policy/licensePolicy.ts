/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import spdxExpressionParse from 'spdx-expression-parse';
import spdxSatisfies from 'spdx-satisfies';

export class LicensePolicy {
  // SPDX-compliant license identifiers allowed in production
  private static readonly LICENSE_WHITELIST_PROD = [
    '0BSD',
    'Apache-2.0',
    'BSD-2-Clause',
    'BSD-3-Clause',
    'CC-BY-3.0',
    'CC-BY-4.0',
    'CC0-1.0',
    'EPL-2.0',
    'ISC',
    'MIT',
    'MIT-0',
    'MPL-2.0',
    'Unlicense',
    'WTFPL',
    'Zlib',
    // permitted by lawyer request as of 2023-11-28
    'BlueOak-1.0.0',
    // permitted by lawyer request as of 2023-11-28
    'Unicode-DFS-2016',
  ];

  // Additional SPDX-compliant licenses allowed in dev dependencies
  private static readonly LICENSE_WHITELIST_PROD_AND_DEV = [
    ...LicensePolicy.LICENSE_WHITELIST_PROD,
    'EUPL-1.1',
    'Python-2.0',
    'Artistic-2.0',
    'LGPL-3.0',
  ];

  private readonly allowedLicenses: readonly string[];

  public constructor(onlyProduction: boolean) {
    this.allowedLicenses = onlyProduction
      ? LicensePolicy.LICENSE_WHITELIST_PROD
      : LicensePolicy.LICENSE_WHITELIST_PROD_AND_DEV;
  }

  /**
   * Checks if a license is allowed according to the whitelist.
   *
   * Note: Non-SPDX licenses should be normalized in licenseNormalizer first
   */
  public isLicenseAllowed(license: string): boolean {
    // Try to parse as SPDX expression (for composite licenses)
    try {
      spdxExpressionParse(license);
      // If it parses successfully, use spdx-satisfies to check
      // The license satisfies our policy if it matches any of the allowed licenses
      return spdxSatisfies(license, this.allowedLicenses);
    } catch (error) {
      // Not a valid SPDX expression, not allowed
      // Log unexpected errors (parsing errors are expected and can be ignored)
      const isParsingError =
        error instanceof Error &&
        (error.name === 'SyntaxError' ||
          error.message.includes('parse') ||
          error.message.includes('invalid'));
      if (!isParsingError) {
        console.warn(
          `Unexpected error while checking license "${license}": ${
            error instanceof Error ? error.message : String(error)
          }`
        );
      }
      return false;
    }
  }
}
