/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import getNotification from './getNotification';
import postFCMToken from './postFCMToken';

export const probandRoutes: ServerRoute[] = [getNotification, postFCMToken];
