/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import getLaboratoryResult from './getLaboratoryResult';
import getLaboratoryResults from './getLaboratoryResults';
import postProbandNeedsMaterial from './postProbandNeedsMaterial';
import putLaboratoryResult from './putLaboratoryResult';

export const probandRoutes: ServerRoute[] = [
  getLaboratoryResult,
  getLaboratoryResults,
  postProbandNeedsMaterial,
  putLaboratoryResult,
];
