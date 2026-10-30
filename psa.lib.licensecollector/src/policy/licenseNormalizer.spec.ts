/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import { normalizeLicense } from './licenseNormalizer';
import { PackageInfo } from '../model';

describe('licenseNormalizer', () => {
  describe('normalizeLicense', () => {
    it('should return the original license if no override matches', () => {
      const packageInfo: PackageInfo = {
        name: 'some-package',
        version: '1.0.0',
        license: 'MIT',
        path: '/path/to/package',
      };

      const result = normalizeLicense(packageInfo);
      expect(result).to.equal('MIT');
    });

    it('should apply package-specific override for @ngx-translate packages', () => {
      const packageInfo: PackageInfo = {
        name: '@ngx-translate/core',
        version: '1.0.0',
        license: 'SEE LICENSE IN LICENSE',
        path: '/path/to/package',
      };

      const result = normalizeLicense(packageInfo);
      expect(result).to.equal('MIT');
    });

    it('should apply package-specific override for khroma', () => {
      const packageInfo: PackageInfo = {
        name: 'khroma',
        version: '1.0.0',
        license: 'Unknown',
        path: '/path/to/package',
      };

      const result = normalizeLicense(packageInfo);
      expect(result).to.equal('MIT');
    });

    it('should apply package-specific override for ansi', () => {
      const packageInfo: PackageInfo = {
        name: 'ansi',
        version: '1.0.0',
        license: 'Unknown',
        path: '/path/to/package',
      };

      const result = normalizeLicense(packageInfo);
      expect(result).to.equal('MIT');
    });

    it('should apply package-specific override for @capacitor/synapse', () => {
      const packageInfo: PackageInfo = {
        name: '@capacitor/synapse',
        version: '1.0.0',
        license: 'ISC',
        path: '/path/to/package',
      };

      const result = normalizeLicense(packageInfo);
      expect(result).to.equal('MIT');
    });

    it('should apply package-specific override for backport', () => {
      const packageInfo: PackageInfo = {
        name: 'backport',
        version: '1.0.0',
        license: 'MIT',
        path: '/path/to/package',
      };

      const result = normalizeLicense(packageInfo);
      expect(result).to.equal('Apache-2.0');
    });

    it('should apply package-specific override for email-validator', () => {
      const packageInfo: PackageInfo = {
        name: 'email-validator',
        version: '1.0.0',
        license: 'MIT',
        path: '/path/to/package',
      };

      const result = normalizeLicense(packageInfo);
      expect(result).to.equal('Unlicense');
    });

    it('should apply package-specific override for @npmcli/redact', () => {
      const packageInfo: PackageInfo = {
        name: '@npmcli/redact',
        version: '1.0.0',
        license: 'ISC',
        path: '/path/to/package',
      };

      const result = normalizeLicense(packageInfo);
      expect(result).to.equal('MIT');
    });

    it('should not apply override if reported license does not match', () => {
      const packageInfo: PackageInfo = {
        name: '@ngx-translate/core',
        version: '1.0.0',
        license: 'MIT', // Different from override condition
        path: '/path/to/package',
      };

      const result = normalizeLicense(packageInfo);
      expect(result).to.equal('MIT'); // Should use spdx-correct or return original
    });

    it('should use spdx-correct for normalization when no override matches', () => {
      const packageInfo: PackageInfo = {
        name: 'some-package',
        version: '1.0.0',
        license: 'mit', // Lowercase, should be normalized to MIT
        path: '/path/to/package',
      };

      const result = normalizeLicense(packageInfo);
      // spdx-correct should normalize 'mit' to 'MIT'
      expect(result).to.equal('MIT');
    });

    it('should handle regex pattern matching for @ngx-translate packages', () => {
      const packageInfo: PackageInfo = {
        name: '@ngx-translate/http-loader',
        version: '1.0.0',
        license: 'SEE LICENSE IN LICENSE',
        path: '/path/to/package',
      };

      const result = normalizeLicense(packageInfo);
      expect(result).to.equal('MIT');
    });
  });
});
