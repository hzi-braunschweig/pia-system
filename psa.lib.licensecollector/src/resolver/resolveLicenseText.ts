/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { LICENSE_NOT_FOUND, PackageInfo } from '../model';
import { resolveFromCompleter } from './fromCompleter';
import { resolveFromPnpmStore } from './fromPnpmStore';
import { resolveFromRepository } from './fromRepository';

export interface ResolveOptions {
  readonly allowNetwork?: boolean;
}

function logResolutionError(
  strategy: string,
  packageInfo: PackageInfo,
  error: unknown
): void {
  console.warn(
    `Failed to resolve license from ${strategy} for ${packageInfo.name}@${
      packageInfo.version
    }: ${error instanceof Error ? error.message : JSON.stringify(error)}`
  );
}

async function tryResolveFromPnpmStore(
  packageInfo: PackageInfo
): Promise<string | null> {
  try {
    const text = await resolveFromPnpmStore(packageInfo);
    if (text && text !== LICENSE_NOT_FOUND) {
      return text;
    }
  } catch (error) {
    logResolutionError('pnpm store', packageInfo, error);
  }
  return null;
}

async function tryResolveFromCompleter(
  packageInfo: PackageInfo
): Promise<string | null> {
  try {
    const text = await resolveFromCompleter(packageInfo);
    if (text && text !== LICENSE_NOT_FOUND) {
      return text;
    }
  } catch (error) {
    logResolutionError('completer', packageInfo, error);
  }
  return null;
}

async function tryResolveFromRepository(
  packageInfo: PackageInfo
): Promise<string | null> {
  try {
    const text = await resolveFromRepository(packageInfo);
    if (text && text !== LICENSE_NOT_FOUND) {
      return text;
    }
  } catch (error) {
    logResolutionError('repository', packageInfo, error);
  }
  return null;
}

/**
 * Resolves license text using a multi-stage strategy:
 * 1. Try to find and validate license files from pnpm store
 * 2. Try file-based completer (symlinks to templates)
 * 3. If network allowed, try to download from repository
 */
export async function resolveLicenseText(
  packageInfo: PackageInfo,
  options: ResolveOptions
): Promise<string> {
  // Strategy 1: Try to resolve from pnpm store (with validation)
  const pnpmResult = await tryResolveFromPnpmStore(packageInfo);
  if (pnpmResult) {
    return pnpmResult;
  }

  // Strategy 2: Try file-based completer (symlinks)
  const completerResult = await tryResolveFromCompleter(packageInfo);
  if (completerResult) {
    return completerResult;
  }

  // Strategy 3: Try to download from repository (if network allowed)
  if (options.allowNetwork) {
    const repositoryResult = await tryResolveFromRepository(packageInfo);
    if (repositoryResult) {
      return repositoryResult;
    }
  }

  // Fallback: return placeholder
  return LICENSE_NOT_FOUND;
}
