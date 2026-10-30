/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { AuthClientSettings } from '../../config/configModel';
import { TsoaAuthenticator } from './tsoaAuthenticator';
import { InvalidAuthorizationTokenError } from '../shared/authErrors';
import {
  DecodedAccessToken,
  isUserAccessToken,
  UserAccessToken,
} from './accessToken';

export const probandSecurity = 'jwt-proband';

/**
 * Authenticates proband requests (the `jwt-proband` security scheme) against the
 * proband realm. Create one instance per service from its introspection client
 * and export its `authenticate` as `hapiAuthentication`:
 *
 * ```ts
 * export const hapiAuthentication = new ProbandApiAuthenticator(
 *   config.servers.authserver.probandTokenIntrospectionClient
 * ).authenticate;
 * ```
 *
 * It accepts only tokens belonging to a real user and resolves with a
 * {@link UserAccessToken}; a public-API client token is rejected. Scopes are
 * realm roles (e.g. `Proband`); with the OR-semantics in
 * {@link TsoaAuthenticator}, `@Security(probandSecurity, ['Proband'])` requires
 * at least one of the listed realm roles.
 */
export class ProbandApiAuthenticator extends TsoaAuthenticator<UserAccessToken> {
  public constructor(authClientSettings: AuthClientSettings) {
    super(probandSecurity, authClientSettings);
  }

  /**
   * Rejects tokens that do not belong to a real user; the proband API is not for
   * service-account clients.
   */
  protected override assertTokenShape(
    token: DecodedAccessToken
  ): UserAccessToken {
    if (!isUserAccessToken(token)) {
      throw new InvalidAuthorizationTokenError();
    }

    return token;
  }
}
