/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import { getDockerLicenses } from './dockerLicenseTexts';

describe('dockerLicenseTexts', () => {
  describe('getDockerLicenses', () => {
    it('should return array of PackageLicense instances', () => {
      const licenses = getDockerLicenses();

      expect(licenses).to.be.an('array');
      expect(licenses.length).to.be.greaterThan(0);
    });

    it('should include node package', () => {
      const licenses = getDockerLicenses();
      const node = licenses.find((l) => l.packageName === 'node');

      expect(node).to.exist;
      expect(node?.licenses).to.equal('MIT');
      expect(node?.licenseText).to.include('The MIT License (MIT)');
    });

    it('should include nginx package', () => {
      const licenses = getDockerLicenses();
      const nginx = licenses.find((l) => l.packageName === 'nginx');

      expect(nginx).to.exist;
      expect(nginx?.licenses).to.equal('BSD-2-Clause');
      expect(nginx?.licenseText).to.include('Redistribution and use');
    });

    it('should include postgres package', () => {
      const licenses = getDockerLicenses();
      const postgres = licenses.find((l) => l.packageName === 'postgres');

      expect(postgres).to.exist;
      expect(postgres?.licenses).to.equal('PostgreSQL');
      expect(postgres?.licenseText).to.include('PostgreSQL');
    });

    it('should have valid PackageLicense structure', () => {
      const licenses = getDockerLicenses();

      for (const license of licenses) {
        expect(license.licenseText.length).to.be.greaterThan(0);
      }
    });
  });
});
