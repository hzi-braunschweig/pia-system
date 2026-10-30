/*
 * SPDX-FileCopyrightText: 2022 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { AuthCredentials } from '@hapi/hapi';
import { hasRealmRole } from './realmRole';
import { MissingStudyAccessError } from './authErrors';

/**
 * Throws {@link MissingStudyAccessError} (403) unless the caller may access the
 * given study. SysAdmins always pass. Use it on native hapi routes to guard a
 * study-scoped operation.
 */
export function assertStudyAccess(
  expectedStudyName: string,
  credentials: Record<string, unknown> & AuthCredentials
): void {
  if (hasRealmRole('SysAdmin', credentials)) {
    return;
  }
  if (hasStudyAccess(expectedStudyName, credentials)) {
    return;
  }
  throw new MissingStudyAccessError(
    `Requesting user has no access to study "${expectedStudyName}"`
  );
}

/**
 * Returns whether the given study is among the caller's `studies`. This is a
 * plain membership check and does NOT grant SysAdmins blanket access — use
 * {@link assertStudyAccess} if you need the SysAdmin bypass.
 */
export function hasStudyAccess(
  expectedStudyName: string,
  credentials: Record<string, unknown>
): boolean {
  return (
    hasStudiesAttribute(credentials) &&
    credentials.studies.includes(expectedStudyName)
  );
}

function hasStudiesAttribute(
  decodedToken: Record<string, unknown>
): decodedToken is { studies: string[] } {
  return (
    'studies' in decodedToken &&
    Array.isArray(decodedToken['studies']) &&
    decodedToken['studies'].every((x) => typeof x === 'string')
  );
}
