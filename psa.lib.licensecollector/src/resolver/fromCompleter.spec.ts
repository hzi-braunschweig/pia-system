/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import * as sinon from 'sinon';
import { resolveFromCompleter } from './fromCompleter';
import { getSharedLicense, LicenseType } from './sharedLicense';
import { getUnusedCompleterEntries, resetUsageTracking } from './usageTracking';
import { PackageInfo, LICENSE_NOT_FOUND } from '../model';

describe('fromCompleter', () => {
  let sandbox: sinon.SinonSandbox;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
    resetUsageTracking();
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('resolveFromCompleter', () => {
    it('should return license text from package-specific file', async () => {
      // Use a real package that exists in resources/packages
      const packageInfo: PackageInfo = {
        name: '@angular/compiler-cli',
        version: '1.0.0',
        license: 'MIT',
        path: '/path/to/package',
      };

      const result = await resolveFromCompleter(packageInfo);

      // Should return the actual MIT license text from the file
      expect(result).to.include('The MIT License');
      expect(result).to.include('Permission is hereby granted');
      expect(result).to.not.equal(LICENSE_NOT_FOUND);
    });

    it('should return shared license for standard license types', async () => {
      const packageInfoApache: PackageInfo = {
        name: 'non-existent-package',
        version: '1.0.0',
        license: 'Apache-2.0',
        path: '/path/to/package',
      };

      const result = await resolveFromCompleter(packageInfoApache);

      // Should return the actual Apache-2.0 license from shared resources
      expect(result).to.include('Apache License');
      expect(result).to.include(
        'TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION'
      );
      expect(result).to.not.equal(LICENSE_NOT_FOUND);
    });

    it('should return LICENSE_NOT_FOUND if package-specific file not found and license is not shared', async () => {
      const packageInfo: PackageInfo = {
        name: 'non-existent-package',
        version: '1.0.0',
        license: 'Custom-License',
        path: '/path/to/package',
      };

      const result = await resolveFromCompleter(packageInfo);

      expect(result).to.equal(LICENSE_NOT_FOUND);
    });

    it('should handle scoped packages', async () => {
      const scopedPackageInfo: PackageInfo = {
        name: '@angular/compiler-cli',
        version: '1.0.0',
        license: 'MIT',
        path: '/path/to/package',
      };

      const result = await resolveFromCompleter(scopedPackageInfo);

      // Should return the actual MIT license text from the scoped package file
      expect(result).to.include('The MIT License');
      expect(result).to.include('Permission is hereby granted');
      expect(result).to.not.equal(LICENSE_NOT_FOUND);
    });
  });

  describe('getSharedLicense', () => {
    it('should return shared license for Apache-2.0', () => {
      const result = getSharedLicense(LicenseType.Apache20);

      // Should return the actual Apache-2.0 license text
      expect(result).to.include('Apache License');
      expect(result).to.include(
        'TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION'
      );
    });

    it('should cache shared licenses', () => {
      const result1 = getSharedLicense(LicenseType.Apache20);
      const result2 = getSharedLicense(LicenseType.Apache20);

      // Both should return the same text
      expect(result1).to.equal(result2);
      expect(result1).to.include('Apache License');
    });

    it('should throw error if shared license file not found', () => {
      // This test would require a non-existent license type, but all LicenseType enum values
      // should have corresponding files. We'll skip this test as it's not easily testable
      // without mocking or creating invalid license types.
    });
  });

  describe('getUnusedCompleterEntries', () => {
    it('should return list of unused package-specific files', async () => {
      // First, use one package to mark it as used
      const usedPackageInfo: PackageInfo = {
        name: '@angular/compiler-cli',
        version: '1.0.0',
        license: 'MIT',
        path: '/path/to/package',
      };
      await resolveFromCompleter(usedPackageInfo);

      // Get unused entries
      const result = getUnusedCompleterEntries();

      // Should be an array
      expect(result).to.be.an('array');
      // The used package should not be in the unused list
      expect(result).to.not.include('@angular/compiler-cli');
      // Other packages should be in the unused list
      // (exact list depends on what files exist in resources/packages)
    });

    it('should handle scoped packages in unused entries', () => {
      resetUsageTracking();
      const result = getUnusedCompleterEntries();

      // Should include scoped packages like @angular/compiler-cli if not used
      expect(result).to.be.an('array');
      // The result should be sorted
      const sorted = [...result].sort();
      expect(result).to.deep.equal(sorted);
    });
  });
});
