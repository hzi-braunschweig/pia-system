/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import { getAdditionalLicenses } from './additionalLicenseTexts';

describe('additionalLicenseTexts', () => {
  describe('getAdditionalLicenses', () => {
    it('should return array of PackageLicense instances', () => {
      const licenses = getAdditionalLicenses();

      expect(licenses).to.be.an('array');
      expect(licenses.length).to.be.greaterThan(0);
    });

    it('should include carlito package', () => {
      const licenses = getAdditionalLicenses();
      const carlito = licenses.find((l) => l.packageName === 'carlito');

      expect(carlito).to.exist;
      expect(carlito?.licenses).to.equal('OFL-1.1');
      expect(carlito?.licenseText).to.include('SIL OPEN FONT LICENSE');
    });

    it('should have valid PackageLicense structure', () => {
      const licenses = getAdditionalLicenses();

      for (const license of licenses) {
        expect(license.licenseText.length).to.be.greaterThan(0);
      }
    });
  });
});
