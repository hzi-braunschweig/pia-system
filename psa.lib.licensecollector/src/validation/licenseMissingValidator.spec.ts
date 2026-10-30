/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import { isLicenseTextMissing } from './licenseMissingValidator';
import { LICENSE_NOT_FOUND } from '../model';

describe('licenseMissingValidator', () => {
  describe('isLicenseMissing', () => {
    it('should return false when license text is found', () => {
      const result = isLicenseTextMissing(
        'some-package',
        '1.0.0',
        'MIT License text'
      );
      expect(result).to.be.false;
    });

    it('should return true when license text is not found and package is not in exceptions', () => {
      const result = isLicenseTextMissing(
        'some-package',
        '1.0.0',
        LICENSE_NOT_FOUND
      );
      expect(result).to.be.true;
    });

    it('should return false when license text is not found but package is in exceptions', () => {
      const result = isLicenseTextMissing(
        '@npmcli/agent',
        '3.0.0',
        LICENSE_NOT_FOUND
      );
      expect(result).to.be.false;
    });

    it('should return false for all exception packages', () => {
      const exceptions: [string, string][] = [
        ['@npmcli/agent', '3.0.0'],
        ['atlassian-openapi', '1.0.21'],
        ['camelize-ts', '1.0.9'],
        ['chai-almost', '1.0.1'],
        ['cypress-log-to-output', '1.1.2'],
        ['emoji-toolkit', '9.0.1'],
        ['err-code', '2.0.3'],
        ['injection-js', '2.6.1'],
        ['leek', '0.0.24'],
        ['long-timeout', '0.1.1'],
        ['ospath', '1.2.2'],
        ['postcss-media-query-parser', '0.2.3'],
        ['stable-hash', '0.0.5'],
        ['superagent-binary-parser', '1.0.1'],
        ['ts-deepmerge', '7.0.3'],
        ['ts-is-present', '1.2.2'],
        ['typed-assert', '1.0.9'],
      ];

      for (const [packageName, version] of exceptions) {
        const result = isLicenseTextMissing(
          packageName,
          version,
          LICENSE_NOT_FOUND
        );
        expect(result).to.be.false;
      }
    });

    it('should return true for packages not in exceptions list', () => {
      const result = isLicenseTextMissing(
        'unknown-package',
        '1.0.0',
        LICENSE_NOT_FOUND
      );
      expect(result).to.be.true;
    });

    it('should return true for exception packages with different versions', () => {
      const result = isLicenseTextMissing(
        '@npmcli/agent',
        '4.0.0',
        LICENSE_NOT_FOUND
      );
      expect(result).to.be.true;
    });
  });
});
