/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import deletePersonalDataOfProband from './deletePersonalDataOfProband';
import getPendingDeletions from './getPendingDeletions';
import getPersonalData from './getPersonalData';
import getPersonalDataEmail from './getPersonalDataEmail';
import putPersonalData from './putPersonalData';

export const internalRoutes: ServerRoute[] = [
  deletePersonalDataOfProband,
  getPendingDeletions,
  getPersonalData,
  getPersonalDataEmail,
  putPersonalData,
];
