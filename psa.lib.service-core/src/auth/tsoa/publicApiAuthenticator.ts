/*
 * SPDX-FileCopyrightText: 2023 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { AuthClientSettings } from '../../config/configModel';
import { TsoaAuthenticator } from './tsoaAuthenticator';
import { InvalidAuthorizationTokenError } from '../shared/authErrors';
import {
  DecodedAccessToken,
  isSystemAccessToken,
  SystemAccessToken,
} from './accessToken';

export const publicApiSecurity = 'jwt-public';

/**
 * Authenticates public-API requests (the `jwt-public` security scheme) against
 * the admin realm. Create one instance per service from its introspection
 * client and export its `authenticate` as `hapiAuthentication`:
 *
 * ```ts
 * export const hapiAuthentication = new PublicApiAuthenticator(
 *   config.servers.authserver.adminTokenIntrospectionClient
 * ).authenticate;
 * ```
 *
 * It accepts only public-API client tokens and resolves with a
 * {@link SystemAccessToken}; a token belonging to a real user is rejected.
 */
export class PublicApiAuthenticator extends TsoaAuthenticator<SystemAccessToken> {
  public constructor(authClientSettings: AuthClientSettings) {
    super(publicApiSecurity, authClientSettings);
  }

  /**
   * Accepts only service-account tokens; a token belonging to a real user
   * (carrying a `username`) is rejected, since the public API is not for people.
   */
  protected override assertTokenShape(
    token: DecodedAccessToken
  ): SystemAccessToken {
    if (!isSystemAccessToken(token)) {
      throw new InvalidAuthorizationTokenError();
    }

    return token;
  }
}
