/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import * as path from 'node:path';
import { compareVersions } from 'compare-versions';
import { getAdditionalLicenses } from '../extras/additionalLicenseTexts';
import { getDockerLicenses } from '../extras/dockerLicenseTexts';
import { PackageInfo, PackageLicense } from '../model';
import { normalizeLicense } from '../policy/licenseNormalizer';
import { LicensePolicy } from '../policy/licensePolicy';
import { resolveLicenseText } from '../resolver/resolveLicenseText';
import { isLicenseTextMissing } from '../validation/licenseMissingValidator';
import { readPnpmLicenses } from './pnpmReader';

interface ReportedPackage {
  id: string;
  license?: string;
  website?: string;
  path?: string;
}

function formatReportedPackage(pkg: ReportedPackage): string {
  let line = pkg.id;
  const details: string[] = [];

  if (pkg.license) {
    line += ` (${pkg.license}`;
    if (pkg.website || pkg.path) {
      line += ' - ';
    }
  } else if (pkg.website || pkg.path) {
    line += ' (';
  }

  if (pkg.website) {
    details.push(pkg.website);
  }
  if (pkg.path) {
    details.push(pkg.path);
  }

  if (details.length > 0) {
    line += details.join(', ');
  }

  if (pkg.license || pkg.website || pkg.path) {
    line += ')';
  }

  return line;
}

export interface CollectOptions {
  root: string;
  excludePackages?: string;
  onlyProduction: boolean;
  addDocker: boolean;
  allowNetwork: boolean;
}

function createExcludeSet(rawExclude?: string): Set<string> {
  if (!rawExclude) {
    return new Set();
  }

  return new Set(
    rawExclude
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean)
  );
}

function buildDisallowedLicense(
  entry: PackageInfo,
  normalizedLicense: string,
  id: string
): ReportedPackage {
  return {
    id,
    license: `${entry.license}${
      normalizedLicense === entry.license
        ? ''
        : ` (normalized to: ${normalizedLicense})`
    }`,
    website: entry.website,
    path: entry.path,
  };
}

function throwIfReported(
  packages: ReportedPackage[],
  message: string,
  instructions?: string
): void {
  if (packages.length === 0) {
    return;
  }

  const licenseList = packages.map(formatReportedPackage).join('\n');
  const suffix = instructions ? `\n\n${instructions}` : '';
  throw new Error(`${message}${licenseList}${suffix}`);
}

/**
 * Deduplicates package entries by package name, keeping only the latest version.
 * For same versions, prefers entries with a website.
 */
function deduplicateEntries(entries: PackageInfo[]): PackageInfo[] {
  const deduplicated = new Map<string, PackageInfo>();

  for (const entry of entries) {
    const existing = deduplicated.get(entry.name);

    if (!existing) {
      deduplicated.set(entry.name, entry);
      continue;
    }

    // Compare versions
    let shouldReplace = false;
    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call
      const comparison = compareVersions(entry.version, existing.version);
      shouldReplace = comparison > 0; // entry has newer version
    } catch {
      // If version comparison fails, keep existing
      shouldReplace = false;
    }

    // If same version, prefer entry with website
    if (!shouldReplace && entry.version === existing.version) {
      shouldReplace = !existing.website && Boolean(entry.website);
    }

    if (shouldReplace) {
      deduplicated.set(entry.name, entry);
    }
  }

  return Array.from(deduplicated.values());
}

/**
 * Validates each package's license against policy and collects license texts.
 *
 * @param entries - Array of package information to process
 * @param policy - License policy to validate against
 * @param excludeSet - Set of package IDs to exclude from processing
 * @param allowNetwork - Whether to allow network requests for fetching license texts
 * @returns Array of validated package licenses with their license texts
 * @throws {Error} If any packages have
 *  - disallowed licenses
 *  - missing license texts
 *  - invalid license texts
 */
async function validateAndCollectLicenses(
  entries: PackageInfo[],
  policy: LicensePolicy,
  excludeSet: Set<string>,
  allowNetwork: boolean
): Promise<PackageLicense[]> {
  const licenses: PackageLicense[] = [];
  const missingLicenses: ReportedPackage[] = [];
  const disallowedLicenses: ReportedPackage[] = [];
  const invalidLicenseTexts: ReportedPackage[] = [];

  for (const entry of entries) {
    const id = `${entry.name}@${entry.version}`;
    if (excludeSet.has(id)) {
      continue;
    }

    const normalizedLicense = normalizeLicense(entry);
    const normalizedEntry: PackageInfo = {
      ...entry,
      license: normalizedLicense,
    };

    if (!policy.isLicenseAllowed(normalizedLicense)) {
      disallowedLicenses.push(
        buildDisallowedLicense(entry, normalizedLicense, id)
      );
      continue;
    }

    const licenseText = await resolveLicenseText(normalizedEntry, {
      allowNetwork,
    });

    if (isLicenseTextMissing(entry.name, entry.version, licenseText)) {
      missingLicenses.push({
        id,
        license: normalizedLicense,
        website: entry.website,
        path: entry.path,
      });
      continue;
    }

    licenses.push({
      packageName: entry.name,
      licenses: normalizedLicense,
      licenseText,
      website: entry.website,
    });
  }

  // Throw errors if any packages were reported
  throwIfReported(
    disallowedLicenses,
    `Found ${disallowedLicenses.length} package(s) with disallowed license types:\n`,
    'Please review the license whitelist in LicensePolicy or remove these packages.'
  );
  throwIfReported(
    missingLicenses,
    `Missing license texts for ${missingLicenses.length} package(s):\n`,
    'Please add these packages to the LicenseTextCompleter or ensure their license files are accessible.'
  );
  throwIfReported(
    invalidLicenseTexts,
    `Invalid license texts for ${invalidLicenseTexts.length} package(s):\n`,
    'The license texts do not contain recognized license snippets. Please add valid license texts to the LicenseTextCompleter.'
  );

  return licenses;
}

export async function collectLicenses(
  opts: CollectOptions
): Promise<PackageLicense[]> {
  const rootAbs = path.resolve(opts.root);
  const policy = new LicensePolicy(opts.onlyProduction);
  const excludeSet = createExcludeSet(opts.excludePackages);

  // Use pnpm licenses command to get package information
  const entries = await readPnpmLicenses(rootAbs, {
    prodOnly: opts.onlyProduction,
  });

  // Deduplicate entries by package name, keeping only the latest version
  const uniqueEntries = deduplicateEntries(entries);

  if (entries.length === uniqueEntries.length) {
    console.log('Found', entries.length, 'packages');
  } else {
    console.log(
      `Found ${entries.length} package entries, deduplicated to ${uniqueEntries.length} unique packages`
    );
  }

  // Process entries and validate licenses
  const licenses = await validateAndCollectLicenses(
    uniqueEntries,
    policy,
    excludeSet,
    opts.allowNetwork
  );

  if (opts.addDocker) {
    licenses.push(...getDockerLicenses());
  }

  licenses.push(...getAdditionalLicenses());

  return licenses.sort((a, b) => a.packageName.localeCompare(b.packageName));
}
