/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { backendMapping } from './backend-mapping';
import { config } from '../config';
import { StudyInvalidPsyeudonymPrefixError } from '../errors';

/**
 * Rejects a pseudonym prefix that is not registered in the backend mapping
 * for this instance so generated pseudonyms always resolve to a known backend.
 * A null/empty prefix will be ignored (it is optional).
 *
 * @param pseudonymOrPrefix - The pseudonym or prefix to check.
 * @throws StudyInvalidPsyeudonymPrefixError if the pseudonym or prefix is not valid.
 */
export function assertValidPseudonymPrefix(
  pseudonymOrPrefix: string | null | undefined
): void {
  if (!pseudonymOrPrefix) {
    return;
  }

  const prefix = pseudonymOrPrefix.split('-')[0];
  const backendUrl = config.probandAppUrl.replace(/\/+$/, '');

  if (config.isDevelopmentSystem && prefix === 'DEV') {
    return;
  }

  if (
    !backendMapping.some((item) => {
      const mappingUrl = item.url.replace(/\/+$/, '');
      return item.prefix === prefix && backendUrl === mappingUrl;
    })
  ) {
    throw new StudyInvalidPsyeudonymPrefixError(
      'The given pseudonym prefix is not valid'
    );
  }
}
