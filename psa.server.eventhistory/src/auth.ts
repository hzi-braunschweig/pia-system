/*
 * SPDX-FileCopyrightText: 2024 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { PublicApiAuthenticator } from '@pia/lib-service-core';
import { config } from './config';

export const hapiAuthentication = new PublicApiAuthenticator(
  config.servers.authserver.adminTokenIntrospectionClient
).authenticate;
