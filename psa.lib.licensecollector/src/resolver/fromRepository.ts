/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import fetch from 'node-fetch';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { LICENSE_NOT_FOUND, PackageInfo, PackageJson } from '../model';
import { validateLicenseText } from '../validation/licenseTextValidator';

// Common license file names (in order of preference)
const LICENSE_FILE_NAMES = [
  'LICENSE',
  'LICENSE.md',
  'LICENSE.txt',
  'License',
  'license',
  'LICENCE',
  'LICENCE.md',
  'LICENCE.txt',
  'Licence',
  'COPYING',
  'COPYING.md',
  'COPYING.txt',
];

// Directory where downloaded licenses are saved
const RESOURCES_DIR = path.join(__dirname, '../../resources/packages');

/**
 * Attempts to download license text from the package's repository.
 * If successful, saves the license text to resources/packages/ for future use.
 *
 * Supports GitHub and GitLab URLs.
 * Tries the default branch and multiple file names (LICENSE, LICENSE.md, etc.).
 */
export async function resolveFromRepository(
  packageInfo: PackageInfo
): Promise<string> {
  // Read package.json to get repository URL
  const packageJsonPath = path.join(packageInfo.path, 'package.json');
  let packageJson: PackageJson;

  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const content = fs.readFileSync(packageJsonPath, 'utf8');
    packageJson = JSON.parse(content) as PackageJson;
  } catch (error) {
    console.error(
      `Failed to read package.json for ${packageInfo.name}@${packageInfo.version}`,
      error
    );
    return LICENSE_NOT_FOUND;
  }

  const repoUrl = packageJson.repository?.url ?? packageInfo.website;
  if (!repoUrl) {
    console.debug('no repository url found for', packageInfo);
    return LICENSE_NOT_FOUND;
  }

  const rawBaseUrl = await convertToRawUrl(repoUrl);
  if (!rawBaseUrl) {
    console.debug('failed to solve raw base url for', repoUrl, packageInfo);
    return LICENSE_NOT_FOUND;
  }

  // Try all combinations of branches and license file names
  const licenseText = await tryDownloadLicense(
    rawBaseUrl,
    packageInfo.license,
    packageInfo.name,
    packageInfo.version
  );

  if (licenseText && licenseText !== LICENSE_NOT_FOUND) {
    // Save the downloaded license for future use
    saveLicenseForCompleter(packageInfo.name, licenseText);
    return licenseText;
  }

  return LICENSE_NOT_FOUND;
}

/**
 * Tries to download a license file from the repository.
 * Attempts multiple branches and file names until a valid license is found.
 */
async function tryDownloadLicense(
  rawBaseUrl: string,
  licenseType: string,
  packageName: string,
  packageVersion: string
): Promise<string> {
  console.log(
    'Try downloading license for',
    packageName + '@' + packageVersion
  );

  for (const fileName of LICENSE_FILE_NAMES) {
    const url = `${rawBaseUrl}/${fileName}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        continue;
      }

      const text = await response.text();
      const trimmedText = text.trim();

      // Validate that the downloaded text matches the declared license type
      try {
        if (
          validateLicenseText(
            trimmedText,
            licenseType,
            packageName,
            packageVersion
          )
        ) {
          return trimmedText;
        }
      } catch (error) {
        console.error('Validation failed for', url, error);
        // Validation failed (unknown license type), continue trying
      }
    } catch (error) {
      console.warn(
        `Failed to download license from ${url}: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  return LICENSE_NOT_FOUND;
}

/**
 * Saves a downloaded license text to the resources/packages directory.
 * Creates necessary subdirectories for scoped packages (e.g., @angular/core).
 */
function saveLicenseForCompleter(
  packageName: string,
  licenseText: string
): void {
  try {
    const fileName = `${packageName}.txt`;
    const filePath = path.join(RESOURCES_DIR, fileName);
    const dirPath = path.dirname(filePath);

    // Create directory structure if it doesn't exist (for scoped packages like @angular/core)
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    if (!fs.existsSync(dirPath)) {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      fs.mkdirSync(dirPath, { recursive: true });
    }

    // Write the license text
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    fs.writeFileSync(filePath, licenseText, 'utf8');
  } catch (error) {
    // Silently fail - saving is optional, we still return the license text
    console.warn(
      `Warning: Could not save license for ${packageName}:`,
      error instanceof Error ? error.message : String(error)
    );
  }
}

function removeHashFragment(url: string): string {
  const [cleanUrl = url] = url.split('#');
  return cleanUrl;
}

interface RepoInfo {
  owner: string;
  repo: string;
}

function extractGitHubInfo(url: string): RepoInfo | null {
  const githubPattern = /github\.com[/:]([^/]+)\/([^/#?]+)/;
  const match = githubPattern.exec(url);
  // eslint-disable-next-line @typescript-eslint/no-magic-numbers
  const owner = match?.[1];
  // eslint-disable-next-line @typescript-eslint/no-magic-numbers
  const repo = match?.[2]?.replace(/\.git$/, '');
  if (owner && repo) {
    return { owner, repo };
  }
  return null;
}

function extractGitLabInfo(url: string): RepoInfo | null {
  const gitlabPattern = /gitlab\.com[/:]([^/]+)\/([^/#?]+)/;
  const match = gitlabPattern.exec(url);
  // eslint-disable-next-line @typescript-eslint/no-magic-numbers
  const owner = match?.[1];
  // eslint-disable-next-line @typescript-eslint/no-magic-numbers
  const repo = match?.[2]?.replace(/\.git$/, '');
  if (owner && repo) {
    return { owner, repo };
  }
  return null;
}

async function getGitHubDefaultBranch(
  owner: string,
  repo: string
): Promise<string> {
  let defaultBranch = 'master';
  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
    const info = (await res.json()) as { default_branch?: string };
    if (info.default_branch) {
      defaultBranch = info.default_branch;
    }
  } catch (error) {
    console.debug(
      `Falling back to default branch for ${owner}/${repo}: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
  return defaultBranch;
}

async function convertGitHubToRawUrl(url: string): Promise<string | null> {
  const info = extractGitHubInfo(url);
  if (!info) {
    return null;
  }

  const defaultBranch = await getGitHubDefaultBranch(info.owner, info.repo);
  return `https://raw.githubusercontent.com/${info.owner}/${info.repo}/${defaultBranch}`;
}

function convertGitLabToRawUrl(url: string): string | null {
  const info = extractGitLabInfo(url);
  if (!info) {
    return null;
  }

  return `https://gitlab.com/${info.owner}/${info.repo}/-/raw/HEAD`;
}

/**
 * Converts a repository URL to a raw content URL.
 *
 * Resolves the default branch from the GitHub API or by using the HEAD commit.
 *
 * Examples:
 * - https://github.com/user/repo -> https://raw.githubusercontent.com/user/repo/master
 * - https://github.com/user/repo#readme -> https://raw.githubusercontent.com/user/repo/main
 * - https://gitlab.com/user/repo -> https://gitlab.com/user/repo/-/raw/HEAD
 */
async function convertToRawUrl(repoUrl: string): Promise<string | null> {
  try {
    const cleanUrl = removeHashFragment(repoUrl);

    if (cleanUrl.includes('github.com')) {
      const result = await convertGitHubToRawUrl(cleanUrl);
      if (result) {
        return result;
      }
    }

    if (cleanUrl.includes('gitlab.com')) {
      const result = convertGitLabToRawUrl(cleanUrl);
      if (result) {
        return result;
      }
    }

    return null;
  } catch (error) {
    console.warn(
      `Failed to convert repository URL ${repoUrl} to raw URL: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
    return null;
  }
}
