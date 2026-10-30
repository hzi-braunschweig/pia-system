/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { AuthTokenMockBuilder } from '@pia/lib-service-core';
import { config } from '../../src/config';

export const apiAddress = `http://localhost:${config.public.port}`;

export const PROBAND_PSEUDONYM = 'test-1234567890';
export const PROBAND_STUDY = 'NAKO-Test';

export const probandHeader = AuthTokenMockBuilder.createAuthHeader({
  roles: ['Proband'],
  username: PROBAND_PSEUDONYM,
  studies: [PROBAND_STUDY],
});

export const forscherHeader = AuthTokenMockBuilder.createAuthHeader({
  roles: ['Forscher'],
  username: 'forscher@example.com',
  studies: [PROBAND_STUDY],
});
