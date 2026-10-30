/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  ConfigUtils,
  GlobalConfig,
  SupersetOfServiceConfig,
} from '@pia/lib-service-core';

const DEFAULT_THS_TIMEOUT_MS = 5000;

const conf = {
  public: GlobalConfig.getPublic('informationservice'),
  services: {
    userservice: GlobalConfig.userservice,
  },
  servers: {
    authserver: {
      probandTokenIntrospectionClient:
        GlobalConfig.authserver.probandTokenIntrospectionClient,
    },
  },
  ths: {
    baseUrl: ConfigUtils.getEnvVariable('THS_BASE_URL'),
    bearerToken: ConfigUtils.getEnvVariable('THS_BEARER_TOKEN'),
    timeoutMs: ConfigUtils.getEnvVariableInt(
      'THS_TIMEOUT_MS',
      DEFAULT_THS_TIMEOUT_MS
    ),
  },
  isDevelopmentSystem: GlobalConfig.isDevelopmentSystem(),
};

export const config: SupersetOfServiceConfig<typeof conf> = conf;
