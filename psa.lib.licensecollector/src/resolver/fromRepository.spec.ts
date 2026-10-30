/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as sinon from 'sinon';
import * as nodeFetchModule from 'node-fetch';
import { LICENSE_NOT_FOUND, PackageInfo } from '../model';
import { resolveFromRepository } from './fromRepository';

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

const createJsonResponse = (data: unknown): nodeFetchModule.Response =>
  new nodeFetchModule.Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

const createTextResponse = (
  text: string,
  status = 200
): nodeFetchModule.Response => new nodeFetchModule.Response(text, { status });

const HTTP_STATUS_NOT_FOUND = 404;

describe('fromRepository', () => {
  let sandbox: sinon.SinonSandbox;
  let testDir: string;

  beforeEach(async () => {
    sandbox = sinon.createSandbox();
    // Create a temporary test directory for package.json files
    testDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'repo-test-'));
  });

  afterEach(async () => {
    sandbox.restore();
    // Clean up test directory
    try {
      await fs.promises.rm(testDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('resolveFromRepository', () => {
    it('should return LICENSE_NOT_FOUND if package.json not found', async () => {
      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: path.join(testDir, 'non-existent'),
        website: 'https://github.com/user/repo',
      };

      const result = await resolveFromRepository(packageInfo);

      expect(result).to.equal(LICENSE_NOT_FOUND);
    });

    it('should return LICENSE_NOT_FOUND if no repository URL found', async () => {
      // Create a package.json without repository URL
      const packageJsonPath = path.join(testDir, 'package.json');
      const packageJson = { name: 'test-package', version: '1.0.0' };
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.promises.writeFile(packageJsonPath, JSON.stringify(packageJson));

      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: testDir,
      };

      const result = await resolveFromRepository(packageInfo);

      expect(result).to.equal(LICENSE_NOT_FOUND);
    });

    it('should download license from GitHub repository', async () => {
      // Create a package.json with GitHub repository URL
      const packageJsonPath = path.join(testDir, 'package.json');
      const packageJson = {
        name: 'test-package',
        version: '1.0.0',
        repository: { url: 'https://github.com/user/repo' },
      };
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.promises.writeFile(packageJsonPath, JSON.stringify(packageJson));

      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: testDir,
        website: 'https://github.com/user/repo',
      };

      const fetchStub = sandbox.stub(nodeFetchModule, 'default');
      fetchStub
        .onFirstCall()
        .resolves(createJsonResponse({ default_branch: 'main' }));
      fetchStub.onSecondCall().resolves(createTextResponse(MIT_LICENSE_TEXT));

      const result = await resolveFromRepository(packageInfo);

      expect(result).to.equal(MIT_LICENSE_TEXT);
    });

    it('should download license from GitLab repository', async () => {
      // Create a package.json with GitLab repository URL
      const packageJsonPath = path.join(testDir, 'package.json');
      const packageJson = {
        name: 'test-package',
        version: '1.0.0',
        repository: { url: 'https://gitlab.com/user/repo' },
      };
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.promises.writeFile(packageJsonPath, JSON.stringify(packageJson));

      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: testDir,
        website: 'https://gitlab.com/user/repo',
      };

      const fetchStub = sandbox.stub(nodeFetchModule, 'default');
      fetchStub.resolves(createTextResponse(MIT_LICENSE_TEXT));

      const result = await resolveFromRepository(packageInfo);

      expect(result).to.equal(MIT_LICENSE_TEXT);
    });

    it('should try multiple license file names', async () => {
      // Create a package.json with GitHub repository URL
      const packageJsonPath = path.join(testDir, 'package.json');
      const packageJson = {
        name: 'test-package',
        version: '1.0.0',
        repository: { url: 'https://github.com/user/repo' },
      };
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.promises.writeFile(packageJsonPath, JSON.stringify(packageJson));

      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: testDir,
        website: 'https://github.com/user/repo',
      };

      const fetchStub = sandbox.stub(nodeFetchModule, 'default');
      fetchStub
        .onFirstCall()
        .resolves(createJsonResponse({ default_branch: 'main' }));
      fetchStub
        .onSecondCall()
        .resolves(createTextResponse('', HTTP_STATUS_NOT_FOUND));
      fetchStub.onThirdCall().resolves(createTextResponse(MIT_LICENSE_TEXT));

      const result = await resolveFromRepository(packageInfo);

      expect(result).to.equal(MIT_LICENSE_TEXT);
    });

    it('should return LICENSE_NOT_FOUND if license validation fails', async () => {
      const invalidLicenseText = 'Invalid license text';

      // Create a package.json with GitHub repository URL
      const packageJsonPath = path.join(testDir, 'package.json');
      const packageJson = {
        name: 'test-package',
        version: '1.0.0',
        repository: { url: 'https://github.com/user/repo' },
      };
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.promises.writeFile(packageJsonPath, JSON.stringify(packageJson));

      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: testDir,
        website: 'https://github.com/user/repo',
      };

      const fetchStub = sandbox.stub(nodeFetchModule, 'default');
      fetchStub
        .onFirstCall()
        .resolves(createJsonResponse({ default_branch: 'main' }));
      fetchStub.onSecondCall().resolves(createTextResponse(invalidLicenseText));

      const result = await resolveFromRepository(packageInfo);

      // Should return LICENSE_NOT_FOUND because validation fails
      expect(result).to.equal(LICENSE_NOT_FOUND);
    });

    it('should return LICENSE_NOT_FOUND if repository URL cannot be converted', async () => {
      // Create a package.json with unknown repository URL
      const packageJsonPath = path.join(testDir, 'package.json');
      const packageJson = {
        name: 'test-package',
        version: '1.0.0',
        repository: { url: 'https://unknown.com/user/repo' },
      };
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.promises.writeFile(packageJsonPath, JSON.stringify(packageJson));

      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: testDir,
        website: 'https://unknown.com/user/repo',
      };

      const result = await resolveFromRepository(packageInfo);

      expect(result).to.equal(LICENSE_NOT_FOUND);
    });

    it('should handle network errors gracefully', async () => {
      // Create a package.json with GitHub repository URL
      const packageJsonPath = path.join(testDir, 'package.json');
      const packageJson = {
        name: 'test-package',
        version: '1.0.0',
        repository: { url: 'https://github.com/user/repo' },
      };
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.promises.writeFile(packageJsonPath, JSON.stringify(packageJson));

      const packageInfo: PackageInfo = {
        name: 'test-package',
        version: '1.0.0',
        license: 'MIT',
        path: testDir,
        website: 'https://github.com/user/repo',
      };

      sandbox
        .stub(nodeFetchModule, 'default')
        .rejects(new Error('Network error'));

      const result = await resolveFromRepository(packageInfo);

      expect(result).to.equal(LICENSE_NOT_FOUND);
    });
  });
});
