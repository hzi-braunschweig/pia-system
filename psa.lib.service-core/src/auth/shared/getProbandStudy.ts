/*
 * SPDX-FileCopyrightText: 2022 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ProbandStudyError } from './authErrors';

/**
 * Returns the single study a proband belongs to. Throws {@link ProbandStudyError}
 * (400) if the caller is in zero or more than one study. Works with any
 * credentials that carry a `studies` list (native or tsoa).
 */
export function getProbandStudy(decodedToken: { studies: string[] }): string {
  if (decodedToken.studies.length !== 1 || !decodedToken.studies[0]) {
    throw new ProbandStudyError();
  }
  return decodedToken.studies[0];
}
