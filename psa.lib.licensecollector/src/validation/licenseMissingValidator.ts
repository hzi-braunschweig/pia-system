/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { LICENSE_NOT_FOUND } from '../model';

/**
 * List of packages that do not own a license text.
 *
 * If you upgrade one of these packages, check if the license text is still missing
 * and just edit the version in this list (we do not need old entries).
 */
const EXCEPTIONS: ReadonlySet<string> = new Set([
  '@npmcli/agent@3.0.0',
  'atlassian-openapi@1.0.21',
  'camelize-ts@1.0.9',
  'chai-almost@1.0.1',
  'cypress-log-to-output@1.1.2',
  'emoji-toolkit@9.0.1',
  'err-code@2.0.3',
  'injection-js@2.6.1',
  'leek@0.0.24',
  'long-timeout@0.1.1',
  'ospath@1.2.2',
  'postcss-media-query-parser@0.2.3',
  'stable-hash@0.0.5',
  'superagent-binary-parser@1.0.1',
  'ts-deepmerge@7.0.3',
  'ts-is-present@1.2.2',
  'typed-assert@1.0.9',
  // specifies MIT in package.json but has no licence file
  'quickjs-wasi@2.2.0',
]);

export function isLicenseTextMissing(
  packageName: string,
  packageVersion: string,
  licenseText: string
): boolean {
  return (
    licenseText === LICENSE_NOT_FOUND &&
    !EXCEPTIONS.has(`${packageName}@${packageVersion}`)
  );
}
