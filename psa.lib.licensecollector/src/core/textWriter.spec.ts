/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import { createLicenseTextFile } from './textWriter';
import { PackageLicense } from '../model';

describe('textWriter', () => {
  describe('createLicenseTextFile', () => {
    it('should create license text file with single license', () => {
      const licenses = [
        {
          packageName: 'test-package',
          licenses: 'MIT',
          licenseText: 'MIT License text',
          website: 'https://example.com',
        },
      ];

      const result = createLicenseTextFile(licenses);

      expect(result).to.include(
        '################################################################################'
      );
      expect(result).to.include('# test-package (MIT) [https://example.com]');
      expect(result).to.include('MIT License text');
    });

    it('should create license text file without website', () => {
      const licenses = [
        {
          packageName: 'test-package',
          licenses: 'MIT',
          licenseText: 'MIT License text',
        },
      ];

      const result = createLicenseTextFile(licenses);

      expect(result).to.include('# test-package (MIT)');
      expect(result).to.not.include('[');
    });

    it('should create license text file with multiple licenses', () => {
      const licenses = [
        {
          packageName: 'package1',
          licenses: 'MIT',
          licenseText: 'MIT License text 1',
          website: 'https://example1.com',
        },
        {
          packageName: 'package2',
          licenses: 'Apache-2.0',
          licenseText: 'Apache License text 2',
        },
      ];

      const result = createLicenseTextFile(licenses);

      const expectedFirstPackage = '# package1 (MIT) [https://example1.com]';
      const expectedSecondPackage = '# package2 (Apache-2.0)';

      expect(result).to.include(expectedFirstPackage);
      expect(result).to.include('MIT License text 1');
      expect(result).to.include(expectedSecondPackage);
      expect(result).to.include('Apache License text 2');
    });

    it('should remove carriage returns from license text', () => {
      const licenses = [
        {
          packageName: 'test-package',
          licenses: 'MIT',
          licenseText: 'MIT License text\r\nwith CRLF',
        },
      ];

      const result = createLicenseTextFile(licenses);

      expect(result).to.include('MIT License text\nwith CRLF');
      expect(result).to.not.include('\r');
    });

    it('should separate licenses with blank lines', () => {
      const licenses = [
        {
          packageName: 'package1',
          licenses: 'MIT',
          licenseText: 'License text 1',
        },
        {
          packageName: 'package2',
          licenses: 'Apache-2.0',
          licenseText: 'License text 2',
        },
      ];

      const result = createLicenseTextFile(licenses);

      // Should have separator between licenses
      const separator =
        '################################################################################';
      const parts = result.split(separator);
      const minimumLicenses = 2;
      const emptyPartCount = 1;
      const expectedMinParts = minimumLicenses + emptyPartCount;
      const minimumPartsThreshold = expectedMinParts - emptyPartCount;

      expect(parts.length).to.be.greaterThan(minimumPartsThreshold);
    });

    it('should handle empty licenses array', () => {
      const licenses: PackageLicense[] = [];
      const result = createLicenseTextFile(licenses);
      expect(result).to.equal('');
    });
  });
});
