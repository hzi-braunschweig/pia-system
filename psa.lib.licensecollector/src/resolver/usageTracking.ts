/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

const RESOURCES_DIR = path.join(__dirname, '../../resources/packages');
const TXT_EXTENSION_LENGTH = 4; // Length of '.txt'

// Usage tracking for reportUnusedCompleter functionality
const usedPackages: Set<string> = new Set();
let availablePackages: Set<string> | null = null;

/**
 * Marks a package as used in usage tracking.
 */
export function markPackageUsed(packageName: string): void {
  usedPackages.add(packageName);
}

/**
 * Initializes the set of available package-specific license files.
 * Scans the resources/packages directory for .txt files, including scoped packages.
 */
function initializeAvailablePackages(): void {
  if (availablePackages !== null) {
    return; // Already initialized
  }

  try {
    availablePackages = collectAvailablePackages();
  } catch (error) {
    availablePackages = new Set();
    console.warn(
      `Warning: Could not read package licenses directory ${RESOURCES_DIR}: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

/**
 * Returns a list of package-specific license files that were never used.
 * Useful for identifying outdated or unnecessary license files.
 */
export function getUnusedCompleterEntries(): string[] {
  initializeAvailablePackages();

  if (!availablePackages) {
    return [];
  }

  const unused: string[] = [];
  for (const packageName of availablePackages) {
    if (!usedPackages.has(packageName)) {
      unused.push(packageName);
    }
  }

  return unused.sort((a, b) => a.localeCompare(b));
}

/**
 * Resets the usage tracking.
 * Useful when running multiple license collection passes.
 */
export function resetUsageTracking(): void {
  usedPackages.clear();
}

function collectAvailablePackages(): Set<string> {
  const packages = new Set<string>();
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  const entries = fs.readdirSync(RESOURCES_DIR, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.txt')) {
      packages.add(entry.name.slice(0, -TXT_EXTENSION_LENGTH));
      continue;
    }

    if (entry.isDirectory() && entry.name.startsWith('@')) {
      collectScopedPackages(packages, entry.name);
    }
  }

  return packages;
}

function collectScopedPackages(packages: Set<string>, scope: string): void {
  const scopedDir = path.join(RESOURCES_DIR, scope);
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const scopedFiles = fs.readdirSync(scopedDir);
    for (const file of scopedFiles) {
      if (file.endsWith('.txt')) {
        packages.add(`${scope}/${file.slice(0, -TXT_EXTENSION_LENGTH)}`);
      }
    }
  } catch (error) {
    console.warn(
      `Warning: Could not read scoped license directory ${scopedDir}: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}
