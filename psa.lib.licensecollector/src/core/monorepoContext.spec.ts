/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable security/detect-non-literal-fs-filename */

import { expect } from 'chai';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';
import { detectMonorepoContext } from './monorepoContext';

describe('monorepoContext', () => {
  let testDir: string;

  beforeEach(async () => {
    testDir = await fs.mkdtemp(path.join(os.tmpdir(), 'monorepo-test-'));
  });

  afterEach(async () => {
    try {
      await fs.rm(testDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('detectMonorepoContext', () => {
    it('should return null workspaceRoot when no pnpm-workspace.yaml found', async () => {
      const result = await detectMonorepoContext(testDir);

      expect(result).to.deep.equal({
        workspaceRoot: null,
        filterName: null,
        sharedWorkspaceLockfile: true,
      });
    });

    it('should find workspace root in current directory', async () => {
      // Create pnpm-workspace.yaml in test directory
      await fs.writeFile(
        path.join(testDir, 'pnpm-workspace.yaml'),
        'packages:\n  - packages/*'
      );

      const result = await detectMonorepoContext(testDir);

      expect(result.workspaceRoot).to.equal(testDir);
    });

    it('should find workspace root in parent directory', async () => {
      // Create workspace structure
      const packagesDir = path.join(testDir, 'packages');
      const packageDir = path.join(packagesDir, 'my-package');
      await fs.mkdir(packageDir, { recursive: true });
      await fs.writeFile(
        path.join(testDir, 'pnpm-workspace.yaml'),
        'packages:\n  - packages/*'
      );

      const result = await detectMonorepoContext(packageDir);

      expect(result.workspaceRoot).to.equal(testDir);
    });

    it('should return filterName from package.json when in subdirectory', async () => {
      // Create workspace structure with package.json
      const packagesDir = path.join(testDir, 'packages');
      const packageDir = path.join(packagesDir, 'my-package');
      await fs.mkdir(packageDir, { recursive: true });
      await fs.writeFile(
        path.join(testDir, 'pnpm-workspace.yaml'),
        'packages:\n  - packages/*'
      );
      await fs.writeFile(
        path.join(packageDir, 'package.json'),
        JSON.stringify({ name: '@my-org/my-package' })
      );

      const result = await detectMonorepoContext(packageDir);

      expect(result.filterName).to.equal('@my-org/my-package');
    });

    it('should return null filterName when rootDir is workspace root', async () => {
      await fs.writeFile(
        path.join(testDir, 'pnpm-workspace.yaml'),
        'packages:\n  - packages/*'
      );

      const result = await detectMonorepoContext(testDir);

      expect(result.filterName).to.be.null;
      expect(result.workspaceRoot).to.equal(testDir);
    });

    it('should detect sharedWorkspaceLockfile: false setting', async () => {
      await fs.writeFile(
        path.join(testDir, 'pnpm-workspace.yaml'),
        'packages:\n  - packages/*\nsharedWorkspaceLockfile: false'
      );

      const result = await detectMonorepoContext(testDir);

      expect(result.sharedWorkspaceLockfile).to.be.false;
    });

    it('should default sharedWorkspaceLockfile to true when not specified', async () => {
      await fs.writeFile(
        path.join(testDir, 'pnpm-workspace.yaml'),
        'packages:\n  - packages/*'
      );

      const result = await detectMonorepoContext(testDir);

      expect(result.sharedWorkspaceLockfile).to.be.true;
    });

    it('should handle case-insensitive sharedWorkspaceLockfile setting', async () => {
      await fs.writeFile(
        path.join(testDir, 'pnpm-workspace.yaml'),
        'packages:\n  - packages/*\nSharedWorkspaceLockfile: FALSE'
      );

      const result = await detectMonorepoContext(testDir);

      expect(result.sharedWorkspaceLockfile).to.be.false;
    });

    it('should return null filterName when package.json has no name', async () => {
      const packagesDir = path.join(testDir, 'packages');
      const packageDir = path.join(packagesDir, 'my-package');
      await fs.mkdir(packageDir, { recursive: true });
      await fs.writeFile(
        path.join(testDir, 'pnpm-workspace.yaml'),
        'packages:\n  - packages/*'
      );
      await fs.writeFile(
        path.join(packageDir, 'package.json'),
        JSON.stringify({ version: '1.0.0' })
      );

      const result = await detectMonorepoContext(packageDir);

      expect(result.filterName).to.be.null;
    });

    it('should return null filterName when package.json does not exist', async () => {
      const packagesDir = path.join(testDir, 'packages');
      const packageDir = path.join(packagesDir, 'my-package');
      await fs.mkdir(packageDir, { recursive: true });
      await fs.writeFile(
        path.join(testDir, 'pnpm-workspace.yaml'),
        'packages:\n  - packages/*'
      );

      const result = await detectMonorepoContext(packageDir);

      expect(result.filterName).to.be.null;
    });
  });
});
