/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import { LicensePolicy } from './licensePolicy';

describe('LicensePolicy', () => {
  describe('isLicenseAllowed', () => {
    describe('production mode', () => {
      it('should allow MIT license', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('MIT')).to.be.true;
      });

      it('should allow Apache-2.0 license', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('Apache-2.0')).to.be.true;
      });

      it('should allow BSD-2-Clause license', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('BSD-2-Clause')).to.be.true;
      });

      it('should allow BSD-3-Clause license', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('BSD-3-Clause')).to.be.true;
      });

      it('should allow ISC license', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('ISC')).to.be.true;
      });

      it('should allow Unlicense license', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('Unlicense')).to.be.true;
      });

      it('should allow WTFPL license', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('WTFPL')).to.be.true;
      });

      it('should allow Zlib license', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('Zlib')).to.be.true;
      });

      it('should allow BlueOak-1.0.0 license', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('BlueOak-1.0.0')).to.be.true;
      });

      it('should allow Unicode-DFS-2016 license', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('Unicode-DFS-2016')).to.be.true;
      });

      it('should not allow LGPL-3.0 in production mode', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('LGPL-3.0')).to.be.false;
      });

      it('should not allow EUPL-1.1 in production mode', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('EUPL-1.1')).to.be.false;
      });

      it('should not allow GPL-3.0 license', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('GPL-3.0')).to.be.false;
      });

      it('should handle composite licenses with AND', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('MIT AND Apache-2.0')).to.be.true;
        expect(policy.isLicenseAllowed('MIT AND GPL-3.0')).to.be.false;
      });
    });

    describe('dev mode (includes dev dependencies)', () => {
      it('should allow LGPL-3.0 in dev mode', () => {
        const policy = new LicensePolicy(false);
        expect(policy.isLicenseAllowed('LGPL-3.0')).to.be.true;
      });

      it('should allow EUPL-1.1 in dev mode', () => {
        const policy = new LicensePolicy(false);
        expect(policy.isLicenseAllowed('EUPL-1.1')).to.be.true;
      });

      it('should allow Python-2.0 in dev mode', () => {
        const policy = new LicensePolicy(false);
        expect(policy.isLicenseAllowed('Python-2.0')).to.be.true;
      });

      it('should allow Artistic-2.0 in dev mode', () => {
        const policy = new LicensePolicy(false);
        expect(policy.isLicenseAllowed('Artistic-2.0')).to.be.true;
      });

      it('should still allow production licenses in dev mode', () => {
        const policy = new LicensePolicy(false);
        expect(policy.isLicenseAllowed('MIT')).to.be.true;
        expect(policy.isLicenseAllowed('Apache-2.0')).to.be.true;
      });

      it('should not allow GPL-3.0 even in dev mode', () => {
        const policy = new LicensePolicy(false);
        expect(policy.isLicenseAllowed('GPL-3.0')).to.be.false;
      });
    });

    describe('invalid SPDX expressions', () => {
      it('should reject invalid license strings', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('Invalid License')).to.be.false;
      });

      it('should reject empty strings', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('')).to.be.false;
      });

      it('should reject malformed SPDX expressions', () => {
        const policy = new LicensePolicy(true);
        expect(policy.isLicenseAllowed('MIT OR')).to.be.false;
        expect(policy.isLicenseAllowed('AND MIT')).to.be.false;
      });
    });
  });
});
