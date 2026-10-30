/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

export const LICENSE_NOT_FOUND = 'license text not found';

export interface PackageJson {
  name?: string;
  version?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  repository?: {
    type?: string;
    url?: string;
  };
}

export interface PackageInfo {
  readonly name: string;
  readonly version: string;
  readonly license: string;
  readonly website?: string;
  readonly path: string;
}

export interface PackageLicense {
  readonly packageName: string;
  readonly licenses: string;
  readonly licenseText: string;
  readonly website?: string;
}
