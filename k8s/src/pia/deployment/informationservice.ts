/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Construct } from 'constructs';
import { Configuration } from '../../configuration';
import { NodeJSService } from '../generic/nodejsservice';
import { Authserver } from './authserver';
import { UserService } from './userservice';

export class InformationService extends NodeJSService {
  public constructor(
    scope: Construct,
    configuration: Configuration,
    {
      userService,
      authServer,
    }: {
      userService: UserService;
      authServer: Authserver;
    }
  ) {
    super(scope, configuration, 'informationservice', {
      USERSERVICE_HOST: userService.internalService.name,
      USERSERVICE_INTERNAL_PORT: userService.internalService.port,

      AUTHSERVER_PORT: authServer.service.port,
      AUTHSERVER_PROBAND_TOKEN_INTROSPECTION_CLIENT_SECRET:
        configuration.variables.authserver
          .probandTokenIntrospectionClientSecret,

      THS_BASE_URL: configuration.variables.informationPortal.thsBaseUrl,
      THS_BEARER_TOKEN:
        configuration.variables.informationPortal.thsBearerToken,
      THS_TIMEOUT_MS: configuration.variables.informationPortal.thsTimeoutMs,
    });
  }
}
