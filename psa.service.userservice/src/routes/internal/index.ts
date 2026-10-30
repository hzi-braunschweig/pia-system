/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import deleteProbandData from './deleteProbandData';
import getExternalIds from './getExternalIds';
import getIds from './getIds';
import getMappingId from './getMappingId';
import getProband from './getProband';
import getProbandByIDS from './getProbandByIDS';
import getProbandsWithAccessToFromProfessional from './getProbandsWithAccessToFromProfessional';
import getPseudonyms from './getPseudonyms';
import getStudy from './getStudy';
import getUserExternalCompliance from './getUserExternalCompliance';
import patchProband from './patchProband';
import postProband from './postProband';

export const internalRoutes: ServerRoute[] = [
  deleteProbandData,
  getExternalIds,
  getIds,
  getMappingId,
  getProband,
  getProbandByIDS,
  getProbandsWithAccessToFromProfessional,
  getPseudonyms,
  getStudy,
  getUserExternalCompliance,
  patchProband,
  postProband,
];
