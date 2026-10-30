/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { PackageLicense } from '../model';

export function createLicenseTextFile(licenses: PackageLicense[]): string {
  let thirdPartyLicenses = '';
  for (const license of licenses) {
    const repo = license.website ? ' [' + license.website + ']' : '';
    thirdPartyLicenses +=
      '################################################################################\n' +
      `# ${license.packageName} (${license.licenses.toString()})${repo}\n` +
      '################################################################################\n\n' +
      `${removeCarriageReturns(license.licenseText)}` +
      '\n\n';
  }
  return thirdPartyLicenses;
}

function removeCarriageReturns(licenseText: string): string {
  return licenseText.replaceAll('\r', '');
}
