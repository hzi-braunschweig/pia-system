/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import * as sinon from 'sinon';
import { resolveLicenseText } from './resolveLicenseText';
import * as fromPnpmStore from './fromPnpmStore';
import * as fromCompleter from './fromCompleter';
import * as fromRepository from './fromRepository';
import { PackageInfo, LICENSE_NOT_FOUND } from '../model';

describe('resolveLicenseText', () => {
  let sandbox: sinon.SinonSandbox;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('resolveLicenseText', () => {
    const packageInfo: PackageInfo = {
      name: 'test-package',
      version: '1.0.0',
      license: 'MIT',
      path: '/path/to/package',
    };

    it('should return license text from pnpm store if available', async () => {
      const licenseText = 'MIT License text from store';
      sandbox.replace(
        fromPnpmStore,
        'resolveFromPnpmStore',
        sinon.fake.resolves(licenseText)
      );

      const result = await resolveLicenseText(packageInfo, {
        allowNetwork: false,
      });

      expect(result).to.equal(licenseText);
    });

    it('should fall back to completer if pnpm store fails', async () => {
      const licenseText = 'MIT License text from completer';
      sandbox.replace(
        fromPnpmStore,
        'resolveFromPnpmStore',
        sinon.fake.resolves(LICENSE_NOT_FOUND)
      );
      sandbox.replace(
        fromCompleter,
        'resolveFromCompleter',
        sinon.fake.resolves(licenseText)
      );

      const result = await resolveLicenseText(packageInfo, {
        allowNetwork: false,
      });

      expect(result).to.equal(licenseText);
    });

    it('should fall back to repository if completer fails and network is allowed', async () => {
      const licenseText = 'MIT License text from repository';
      sandbox.replace(
        fromPnpmStore,
        'resolveFromPnpmStore',
        sinon.fake.resolves(LICENSE_NOT_FOUND)
      );
      sandbox.replace(
        fromCompleter,
        'resolveFromCompleter',
        sinon.fake.resolves(LICENSE_NOT_FOUND)
      );
      sandbox.replace(
        fromRepository,
        'resolveFromRepository',
        sinon.fake.resolves(licenseText)
      );

      const result = await resolveLicenseText(packageInfo, {
        allowNetwork: true,
      });

      expect(result).to.equal(licenseText);
    });

    it('should not try repository if network is not allowed', async () => {
      sandbox.replace(
        fromPnpmStore,
        'resolveFromPnpmStore',
        sinon.fake.resolves(LICENSE_NOT_FOUND)
      );
      sandbox.replace(
        fromCompleter,
        'resolveFromCompleter',
        sinon.fake.resolves(LICENSE_NOT_FOUND)
      );
      const repositoryStub = sandbox.replace(
        fromRepository,
        'resolveFromRepository',
        sinon.fake.resolves(LICENSE_NOT_FOUND)
      );

      const result = await resolveLicenseText(packageInfo, {
        allowNetwork: false,
      });

      expect(result).to.equal(LICENSE_NOT_FOUND);
      expect(repositoryStub.called).to.be.false;
    });

    it('should return LICENSE_NOT_FOUND if all strategies fail', async () => {
      sandbox.replace(
        fromPnpmStore,
        'resolveFromPnpmStore',
        sinon.fake.resolves(LICENSE_NOT_FOUND)
      );
      sandbox.replace(
        fromCompleter,
        'resolveFromCompleter',
        sinon.fake.resolves(LICENSE_NOT_FOUND)
      );
      sandbox.replace(
        fromRepository,
        'resolveFromRepository',
        sinon.fake.resolves(LICENSE_NOT_FOUND)
      );

      const result = await resolveLicenseText(packageInfo, {
        allowNetwork: true,
      });

      expect(result).to.equal(LICENSE_NOT_FOUND);
    });

    it('should handle errors from pnpm store gracefully', async () => {
      const licenseText = 'MIT License text from completer';
      sandbox.replace(
        fromPnpmStore,
        'resolveFromPnpmStore',
        sinon.fake.rejects(new Error('Store error'))
      );
      sandbox.replace(
        fromCompleter,
        'resolveFromCompleter',
        sinon.fake.resolves(licenseText)
      );

      const result = await resolveLicenseText(packageInfo, {
        allowNetwork: false,
      });

      expect(result).to.equal(licenseText);
    });

    it('should handle errors from completer gracefully', async () => {
      const licenseText = 'MIT License text from repository';
      sandbox.replace(
        fromPnpmStore,
        'resolveFromPnpmStore',
        sinon.fake.resolves(LICENSE_NOT_FOUND)
      );
      sandbox.replace(
        fromCompleter,
        'resolveFromCompleter',
        sinon.fake.throws(new Error('Completer error'))
      );
      sandbox.replace(
        fromRepository,
        'resolveFromRepository',
        sinon.fake.resolves(licenseText)
      );

      const result = await resolveLicenseText(packageInfo, {
        allowNetwork: true,
      });

      expect(result).to.equal(licenseText);
    });

    it('should handle errors from repository gracefully', async () => {
      sandbox.replace(
        fromPnpmStore,
        'resolveFromPnpmStore',
        sinon.fake.resolves(LICENSE_NOT_FOUND)
      );
      sandbox.replace(
        fromCompleter,
        'resolveFromCompleter',
        sinon.fake.resolves(LICENSE_NOT_FOUND)
      );
      sandbox.replace(
        fromRepository,
        'resolveFromRepository',
        sinon.fake.rejects(new Error('Repository error'))
      );

      const result = await resolveLicenseText(packageInfo, {
        allowNetwork: true,
      });

      expect(result).to.equal(LICENSE_NOT_FOUND);
    });
  });
});
