/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ProbandApiAuthenticator } from '@pia/lib-service-core';
import { config } from './config';

// Construct the authenticator once; its `authenticate` method is the
// `hapiAuthentication` callback tsoa expects.
export const hapiAuthentication = new ProbandApiAuthenticator(
  config.servers.authserver.probandTokenIntrospectionClient
).authenticate;
