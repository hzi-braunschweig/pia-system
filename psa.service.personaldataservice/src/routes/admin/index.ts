/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import deletePendingDeletion from './deletePendingDeletion';
import getPendingDeletion from './getPendingDeletion';
import getPendingDeletions from './getPendingDeletions';
import getPersonalData from './getPersonalData';
import getPersonalDataForProband from './getPersonalDataForProband';
import postPendingDeletion from './postPendingDeletion';
import putPendingDeletion from './putPendingDeletion';
import putPersonalData from './putPersonalData';

export const adminRoutes: ServerRoute[] = [
  deletePendingDeletion,
  getPendingDeletion,
  getPendingDeletions,
  getPersonalData,
  getPersonalDataForProband,
  postPendingDeletion,
  putPendingDeletion,
  putPersonalData,
];
