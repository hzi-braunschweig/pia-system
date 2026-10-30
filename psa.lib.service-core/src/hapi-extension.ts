/*
 * SPDX-FileCopyrightText: 2024 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { InternalRequestDefaults } from '@hapi/hapi';
import { CredentialsExtra } from './auth/hapi-native/credentials';

declare module '@hapi/hapi' {
  interface ReqRefDefaults extends InternalRequestDefaults {
    AuthCredentialsExtra: CredentialsExtra;
  }
}
