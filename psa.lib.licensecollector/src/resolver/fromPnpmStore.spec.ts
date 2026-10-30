/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect, use } from 'chai';
import chaiAsPromised from 'chai-as-promised';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';
import { resolveFromPnpmStore } from './fromPnpmStore';
import { PackageInfo, LICENSE_NOT_FOUND } from '../model';

use(chaiAsPromised);

// Real MIT license text that will pass validation
const MIT_LICENSE_TEXT = `The MIT License (MIT)

Copyright (c) 2025 Test

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.`;

describe('fromPnpmStore', () => {
  let testDir: string;

  beforeEach(async () => {
    // Create a temporary test directory
    testDir = await fs.mkdtemp(path.join(os.tmpdir(), 'license-test-'));
  });

  afterEach(async () => {
    // Clean up test directory
    try {
      await fs.rm(testDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('resolveFromPnpmStore', () => {
    it('should throw error if package path is missing', async () => {
      const packageInfoNoPath: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: '',
      };

      await expect(resolveFromPnpmStore(packageInfoNoPath)).to.be.rejectedWith(
        'pnpm licenses did not find a path'
      );
    });

    it('should return LICENSE_NOT_FOUND if no license files found', async () => {
      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: testDir,
      };

      const result = await resolveFromPnpmStore(packageInfo);

      expect(result).to.equal(LICENSE_NOT_FOUND);
    });

    it('should return LICENSE_NOT_FOUND if license files found but none are valid', async () => {
      // Create a LICENSE file with invalid content
      const invalidLicensePath = path.join(testDir, 'LICENSE');
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.writeFile(invalidLicensePath, 'Invalid license text');

      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: testDir,
      };

      const result = await resolveFromPnpmStore(packageInfo);

      expect(result).to.equal(LICENSE_NOT_FOUND);
    });

    it('should return valid license text from LICENSE file', async () => {
      // Create a LICENSE file with valid MIT license text
      const licensePath = path.join(testDir, 'LICENSE');
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.writeFile(licensePath, MIT_LICENSE_TEXT);

      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: testDir,
      };

      const result = await resolveFromPnpmStore(packageInfo);

      expect(result).to.equal(MIT_LICENSE_TEXT);
    });

    it('should prefer LICENSE over LICENSE.txt', async () => {
      // Create both LICENSE and LICENSE.txt files
      const licensePath = path.join(testDir, 'LICENSE');
      const licenseTxtPath = path.join(testDir, 'LICENSE.txt');
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.writeFile(licensePath, MIT_LICENSE_TEXT);
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.writeFile(licenseTxtPath, 'Different license text');

      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: testDir,
      };

      const result = await resolveFromPnpmStore(packageInfo);

      // Should prefer LICENSE over LICENSE.txt
      expect(result).to.equal(MIT_LICENSE_TEXT);
    });

    it('should handle errors gracefully and return LICENSE_NOT_FOUND', async () => {
      // Use a non-existent directory
      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: path.join(testDir, 'non-existent'),
      };

      const result = await resolveFromPnpmStore(packageInfo);

      expect(result).to.equal(LICENSE_NOT_FOUND);
    });

    it('should try multiple license file patterns', async () => {
      // Create LICENSE-MIT file
      const licenseMitPath = path.join(testDir, 'LICENSE-MIT');
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.writeFile(licenseMitPath, MIT_LICENSE_TEXT);

      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: testDir,
      };

      const result = await resolveFromPnpmStore(packageInfo);

      expect(result).to.equal(MIT_LICENSE_TEXT);
    });
  });
});
