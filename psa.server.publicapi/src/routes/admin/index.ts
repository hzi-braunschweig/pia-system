/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import deleteApiClient from './deleteApiClient';
import getApiClients from './getApiClients';
import postApiClient from './postApiClient';

export const adminRoutes: ServerRoute[] = [
  deleteApiClient,
  getApiClients,
  postApiClient,
];
