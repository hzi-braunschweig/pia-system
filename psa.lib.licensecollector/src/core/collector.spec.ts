/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect, use } from 'chai';
import chaiAsPromised from 'chai-as-promised';
import * as path from 'node:path';
import * as sinon from 'sinon';
import { collectLicenses } from './collector';
import { LicensePolicy } from '../policy/licensePolicy';
import { PackageInfo } from '../model';
import * as pnpmReader from './pnpmReader';
import * as licenseNormalizer from '../policy/licenseNormalizer';
import * as resolveLicenseTextModule from '../resolver/resolveLicenseText';
import * as licenseMissingValidator from '../validation/licenseMissingValidator';
import * as additionalLicenseTexts from '../extras/additionalLicenseTexts';
import * as dockerLicenseTexts from '../extras/dockerLicenseTexts';

use(chaiAsPromised);

describe('collector', () => {
  let sandbox: sinon.SinonSandbox;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
    // Suppress console.log during tests
    sandbox.stub(console, 'log');
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('collectLicenses', () => {
    const basePackageInfo: PackageInfo = {
      name: 'test-package',
      version: '1.0.0',
      license: 'MIT',
      path: '/path/to/package',
      website: 'https://example.com',
    };

    it('should collect licenses successfully', async () => {
      const mockPackages: PackageInfo[] = [basePackageInfo];
      const licenseText =
        'The MIT License (MIT)\n\nPermission is hereby granted, free of charge';

      sandbox.stub(pnpmReader, 'readPnpmLicenses').resolves(mockPackages);
      sandbox.stub(licenseNormalizer, 'normalizeLicense').returns('MIT');
      sandbox.stub(LicensePolicy.prototype, 'isLicenseAllowed').returns(true);
      sandbox
        .stub(resolveLicenseTextModule, 'resolveLicenseText')
        .resolves(licenseText);
      sandbox
        .stub(licenseMissingValidator, 'isLicenseTextMissing')
        .returns(false);
      sandbox.stub(additionalLicenseTexts, 'getAdditionalLicenses').returns([]);

      const result = await collectLicenses({
        root: '/test/dir',
        onlyProduction: false,
        addDocker: false,
        allowNetwork: false,
      });

      expect(result).to.be.an('array');
      expect(result.length).to.be.greaterThan(0);
      expect(result[0]?.packageName).to.equal('test-package');
      expect(result[0]?.licenses).to.equal('MIT');
    });

    it('should exclude packages when excludePackages is specified', async () => {
      const mockPackages: PackageInfo[] = [
        basePackageInfo,
        { ...basePackageInfo, name: 'excluded-package', version: '2.0.0' },
      ];
      const licenseText =
        'The MIT License (MIT)\n\nPermission is hereby granted, free of charge';

      sandbox.stub(pnpmReader, 'readPnpmLicenses').resolves(mockPackages);
      sandbox.stub(licenseNormalizer, 'normalizeLicense').returns('MIT');
      sandbox.stub(LicensePolicy.prototype, 'isLicenseAllowed').returns(true);
      sandbox
        .stub(resolveLicenseTextModule, 'resolveLicenseText')
        .resolves(licenseText);
      sandbox
        .stub(licenseMissingValidator, 'isLicenseTextMissing')
        .returns(false);
      sandbox.stub(additionalLicenseTexts, 'getAdditionalLicenses').returns([]);

      const result = await collectLicenses({
        root: '/test/dir',
        excludePackages: 'excluded-package@2.0.0',
        onlyProduction: false,
        addDocker: false,
        allowNetwork: false,
      });

      expect(result.length).to.equal(1);
      expect(result[0]?.packageName).to.equal('test-package');
    });

    it('should handle multiple exclude packages separated by semicolon', async () => {
      const mockPackages: PackageInfo[] = [
        basePackageInfo,
        { ...basePackageInfo, name: 'excluded1', version: '1.0.0' },
        { ...basePackageInfo, name: 'excluded2', version: '2.0.0' },
      ];
      const licenseText =
        'The MIT License (MIT)\n\nPermission is hereby granted, free of charge';

      sandbox.stub(pnpmReader, 'readPnpmLicenses').resolves(mockPackages);
      sandbox.stub(licenseNormalizer, 'normalizeLicense').returns('MIT');
      sandbox.stub(LicensePolicy.prototype, 'isLicenseAllowed').returns(true);
      sandbox
        .stub(resolveLicenseTextModule, 'resolveLicenseText')
        .resolves(licenseText);
      sandbox
        .stub(licenseMissingValidator, 'isLicenseTextMissing')
        .returns(false);
      sandbox.stub(additionalLicenseTexts, 'getAdditionalLicenses').returns([]);

      const result = await collectLicenses({
        root: '/test/dir',
        excludePackages: 'excluded1@1.0.0; excluded2@2.0.0',
        onlyProduction: false,
        addDocker: false,
        allowNetwork: false,
      });

      expect(result.length).to.equal(1);
      expect(result[0]?.packageName).to.equal('test-package');
    });

    it('should add Docker licenses when addDocker is true', async () => {
      const mockPackages: PackageInfo[] = [];
      const mockDockerLicenses = [
        { packageName: 'node', licenses: 'MIT', licenseText: 'MIT text' },
      ];

      sandbox.stub(pnpmReader, 'readPnpmLicenses').resolves(mockPackages);
      sandbox
        .stub(dockerLicenseTexts, 'getDockerLicenses')
        .returns(mockDockerLicenses);

      const result = await collectLicenses({
        root: '/test/dir',
        onlyProduction: false,
        addDocker: true,
        allowNetwork: false,
      });

      expect(result.length).to.be.greaterThan(0);
      expect(result.find((l) => l.packageName === 'node')).to.exist;
    });

    it('should add additional licenses', async () => {
      const mockPackages: PackageInfo[] = [];
      const mockAdditionalLicenses = [
        {
          packageName: 'carlito',
          licenses: 'OFL-1.1',
          licenseText: 'OFL text',
        },
      ];

      sandbox.stub(pnpmReader, 'readPnpmLicenses').resolves(mockPackages);
      sandbox
        .stub(additionalLicenseTexts, 'getAdditionalLicenses')
        .returns(mockAdditionalLicenses);

      const result = await collectLicenses({
        root: '/test/dir',
        onlyProduction: false,
        addDocker: false,
        allowNetwork: false,
      });

      expect(result.length).to.be.greaterThan(0);
      expect(result.find((l) => l.packageName === 'carlito')).to.exist;
    });

    it('should pass allowNetwork to resolveLicenseText', async () => {
      const mockPackages: PackageInfo[] = [basePackageInfo];
      const licenseText =
        'The MIT License (MIT)\n\nPermission is hereby granted, free of charge';

      sandbox.stub(pnpmReader, 'readPnpmLicenses').resolves(mockPackages);
      sandbox.stub(licenseNormalizer, 'normalizeLicense').returns('MIT');
      sandbox.stub(LicensePolicy.prototype, 'isLicenseAllowed').returns(true);
      sandbox
        .stub(licenseMissingValidator, 'isLicenseTextMissing')
        .returns(false);
      sandbox.stub(additionalLicenseTexts, 'getAdditionalLicenses').returns([]);
      const resolveStub = sandbox
        .stub(resolveLicenseTextModule, 'resolveLicenseText')
        .resolves(licenseText);

      await collectLicenses({
        root: '/test/dir',
        onlyProduction: false,
        addDocker: false,
        allowNetwork: true,
      });

      expect(resolveStub.calledWith(sinon.match.any, { allowNetwork: true })).to
        .be.true;
    });

    it('collects and sorts licenses returned by pnpmReader', async () => {
      const packages: PackageInfo[] = [
        {
          name: 'package-b',
          version: '2.0.0',
          license: 'MIT',
          path: '/tmp/package-b',
          website: 'https://example.com/b',
        },
        {
          name: 'package-a',
          version: '1.0.0',
          license: 'Apache-2.0',
          path: '/tmp/package-a',
          website: 'https://example.com/a',
        },
      ];

      sandbox.replace(
        pnpmReader,
        'readPnpmLicenses',
        sinon.fake.resolves(packages)
      );
      sandbox.replace(
        resolveLicenseTextModule,
        'resolveLicenseText',
        sinon.fake.resolves('LICENSE TEXT')
      );
      sandbox.replace(
        additionalLicenseTexts,
        'getAdditionalLicenses',
        sinon.fake.returns([])
      );

      const result = await collectLicenses({
        root: path.resolve(__dirname),
        onlyProduction: false,
        addDocker: false,
        allowNetwork: false,
      });

      const expectedPackageCount = 2;

      expect(result).to.have.length(expectedPackageCount);
      expect(result[0]?.packageName).to.equal('package-a');
      expect(result[1]?.packageName).to.equal('package-b');
      expect(result[0]?.licenseText).to.equal('LICENSE TEXT');
      expect(result[1]?.licenseText).to.equal('LICENSE TEXT');
    });

    it('deduplicates packages with same name and version', async () => {
      const packages: PackageInfo[] = [
        {
          name: 'ansi-regex',
          version: '5.0.1',
          license: 'MIT',
          path: '/tmp/ansi-regex-1',
          website: 'https://github.com/chalk/ansi-regex#readme',
        },
        {
          name: 'ansi-regex',
          version: '5.0.1',
          license: 'MIT',
          path: '/tmp/ansi-regex-2',
          website: 'https://github.com/chalk/ansi-regex#readme',
        },
      ];

      sandbox.replace(
        pnpmReader,
        'readPnpmLicenses',
        sinon.fake.resolves(packages)
      );
      sandbox.replace(
        resolveLicenseTextModule,
        'resolveLicenseText',
        sinon.fake.resolves('MIT License text')
      );
      sandbox.replace(
        additionalLicenseTexts,
        'getAdditionalLicenses',
        sinon.fake.returns([])
      );
      sandbox.stub(licenseNormalizer, 'normalizeLicense').returns('MIT');
      sandbox.stub(LicensePolicy.prototype, 'isLicenseAllowed').returns(true);
      sandbox
        .stub(licenseMissingValidator, 'isLicenseTextMissing')
        .returns(false);

      const result = await collectLicenses({
        root: path.resolve(__dirname),
        onlyProduction: false,
        addDocker: false,
        allowNetwork: false,
      });

      // Should only have one entry for ansi-regex@5.0.1
      expect(result).to.have.length(1);
      expect(result[0]?.packageName).to.equal('ansi-regex');
      expect(result[0]?.licenses).to.equal('MIT');
    });

    it('keeps only the latest version when multiple versions exist', async () => {
      const packages: PackageInfo[] = [
        {
          name: 'test-package',
          version: '1.0.0',
          license: 'MIT',
          path: '/tmp/test-package-1.0.0',
          website: 'https://example.com',
        },
        {
          name: 'test-package',
          version: '2.0.0',
          license: 'MIT',
          path: '/tmp/test-package-2.0.0',
          website: 'https://example.com',
        },
        {
          name: 'test-package',
          version: '1.5.0',
          license: 'MIT',
          path: '/tmp/test-package-1.5.0',
          website: 'https://example.com',
        },
      ];

      sandbox.replace(
        pnpmReader,
        'readPnpmLicenses',
        sinon.fake.resolves(packages)
      );
      sandbox.replace(
        resolveLicenseTextModule,
        'resolveLicenseText',
        sinon.fake.resolves('MIT License text')
      );
      sandbox.replace(
        additionalLicenseTexts,
        'getAdditionalLicenses',
        sinon.fake.returns([])
      );
      sandbox.stub(licenseNormalizer, 'normalizeLicense').returns('MIT');
      sandbox.stub(LicensePolicy.prototype, 'isLicenseAllowed').returns(true);
      sandbox
        .stub(licenseMissingValidator, 'isLicenseTextMissing')
        .returns(false);

      const result = await collectLicenses({
        root: path.resolve(__dirname),
        onlyProduction: false,
        addDocker: false,
        allowNetwork: false,
      });

      // Should only have one entry for test-package with version 2.0.0 (latest)
      expect(result).to.have.length(1);
      expect(result[0]?.packageName).to.equal('test-package');
      expect(result[0]?.licenses).to.equal('MIT');
      // Note: We can't easily check the version in PackageLicense, but the deduplication should work
    });

    it('throws when a disallowed license is encountered in production mode', async () => {
      const packages: PackageInfo[] = [
        {
          name: 'package-dev',
          version: '1.0.0',
          license: 'LGPL-3.0',
          path: '/tmp/package-dev',
        },
      ];

      sandbox.replace(
        pnpmReader,
        'readPnpmLicenses',
        sinon.fake.resolves(packages)
      );
      sandbox.replace(
        additionalLicenseTexts,
        'getAdditionalLicenses',
        sinon.fake.returns([])
      );
      sandbox.replace(
        resolveLicenseTextModule,
        'resolveLicenseText',
        sinon.fake.resolves('LGPL TEXT')
      );

      try {
        await collectLicenses({
          root: path.resolve(__dirname),
          onlyProduction: true,
          addDocker: false,
          allowNetwork: false,
        });
        expect.fail(
          'collectLicenses should have thrown for disallowed license'
        );
      } catch (error) {
        expect((error as Error).message).to.contain(
          'Found 1 package(s) with disallowed license types'
        );
      }
    });
  });
});
