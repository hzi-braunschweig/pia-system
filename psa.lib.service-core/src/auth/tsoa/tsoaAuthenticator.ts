/*
 * SPDX-FileCopyrightText: 2023 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import Hapi from '@hapi/hapi';
import { decode, JwtPayload } from 'jsonwebtoken';
import fetch from 'node-fetch';
import { AuthClientSettings } from '../../config/configModel';
import { hasStudyAccess } from '../shared/assertStudyAccess';
import {
  InvalidAuthorizationTokenError,
  MissingApiRoleError,
  MissingStudyAccessError,
} from '../shared/authErrors';
import { DecodedAccessToken, isDecodedAccessToken } from './accessToken';
import { ScopeFor } from './authScope';

interface TokenIntrospectionResult {
  active: boolean;
}

/**
 * Signature of the `hapiAuthentication` function a service exports for tsoa.
 * tsoa calls it for every `@Security(securityName, scopes)` on a route; it must
 * resolve with the authenticated token or reject to deny the request.
 *
 * Use the type parameter `T` to declare which token the function returns (e.g.
 * `HapiAuthentication<SystemAccessToken>` for a public-API-only service). The
 * accepted `scopes` follow from `T`: {@link ApiRole}s for a public-API token,
 * {@link RealmRole}s for a user token (see {@link ScopeFor}).
 */
export type HapiAuthentication<
  T extends DecodedAccessToken = DecodedAccessToken
> = (
  request: Hapi.Request,
  securityName: string,
  scopes?: ScopeFor<T>[]
) => Promise<T>;

/**
 * Base class for the token-based authenticators used on tsoa routes. Subclass it
 * per realm/scheme (see {@link PublicApiAuthenticator}); a subclass is bound to
 * one `securityName` and validates the bearer token by introspecting it against
 * the configured Keycloak realm.
 *
 * Wire it into a service by exporting an instance's {@link authenticate} as
 * `hapiAuthentication`:
 *
 * ```ts
 * export const hapiAuthentication = new PublicApiAuthenticator(settings).authenticate;
 * ```
 *
 * To serve several schemes from one service, combine instances with
 * {@link combineAuthenticators}.
 */
export abstract class TsoaAuthenticator<
  T extends DecodedAccessToken = DecodedAccessToken
> {
  protected constructor(
    public readonly securityName: string,
    private readonly authClientSettings: AuthClientSettings
  ) {}

  /**
   * Authenticates a request: validates the bearer token, checks the caller's
   * access to the route's study and that they hold at least one of the required
   * `scopes`. Resolves with the decoded token on success; rejects with a 401 if
   * the token is missing/invalid or a 403 if access is denied.
   *
   * Export this as a service's `hapiAuthentication` — tsoa invokes it directly.
   */
  public readonly authenticate: HapiAuthentication<T> = async (
    request,
    securityNameOfPath,
    scopes
  ) => {
    if (securityNameOfPath !== this.securityName) {
      throw new Error('Unknown security configuration');
    }

    if (!scopes || scopes.length === 0) {
      throw new Error('No scopes provided for authenticator');
    }

    const authToken = (request.headers['Authorization'] ??
      request.headers['authorization']) as string;

    if (!authToken) {
      throw new InvalidAuthorizationTokenError();
    }

    const decodedToken = this.assertTokenShape(
      await this.verifyToken(authToken.replace('Bearer', '').trim())
    );

    this.assertStudyAccess(request, decodedToken);
    this.assertPermissions(decodedToken, scopes);

    return decodedToken;
  };

  /**
   * Override in a subclass that accepts only a specific kind of token: check the
   * token here and throw {@link InvalidAuthorizationTokenError} if it is not the
   * expected kind, then return it as `T`. The default accepts any valid token.
   */
  protected assertTokenShape(token: DecodedAccessToken): T {
    return token as T;
  }

  private async verifyToken(authToken: string): Promise<DecodedAccessToken> {
    const decodedToken: JwtPayload | null = decode(authToken, {
      json: true,
    });

    if (
      decodedToken === null ||
      !isDecodedAccessToken(decodedToken) ||
      !(await this.isTokenValid(authToken))
    ) {
      throw new InvalidAuthorizationTokenError();
    }

    return decodedToken;
  }

  private async isTokenValid(authToken: string): Promise<boolean> {
    try {
      const res = await fetch(
        `${this.authClientSettings.connection.url}/realms/${this.authClientSettings.realm}/protocol/openid-connect/token/introspect`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: `client_id=${encodeURIComponent(
            this.authClientSettings.clientId
          )}&client_secret=${encodeURIComponent(
            this.authClientSettings.secret
          )}&token=${encodeURIComponent(authToken)}`,
        }
      );

      return ((await res.json()) as TokenIntrospectionResult).active;
    } catch {
      // Any error reaching the auth server means the token cannot be
      // confirmed active, so it is treated as invalid.
      return false;
    }
  }

  /**
   * Denies the request if the caller has no access to the study named in the
   * `studyName` path parameter. Routes that take the study from a query or body
   * parameter instead are NOT covered here and must filter on
   * `request.user.studies` themselves (see eventhistory's EventFacade).
   */
  private assertStudyAccess(
    request: Hapi.Request,
    decodedToken: DecodedAccessToken
  ): void {
    const expectedStudyName = request.params['studyName']!;

    if (!expectedStudyName) {
      return;
    }

    if (!hasStudyAccess(expectedStudyName, decodedToken)) {
      throw new MissingStudyAccessError(
        `Requesting user has no access to study "${expectedStudyName}"`
      );
    }
  }

  /**
   * Checks that the token has at least one of the given roles (OR-semantics).
   * If no scopes are provided, the check is skipped.
   */
  private assertPermissions(
    decodedToken: DecodedAccessToken,
    scopes?: ScopeFor<T>[]
  ): void {
    if (!scopes || scopes.length === 0) {
      return;
    }

    const realmAccess = decodedToken.realm_access;

    if (
      !realmAccess ||
      !Array.isArray(realmAccess.roles) ||
      !scopes.some((scope) => realmAccess.roles.includes(scope))
    ) {
      throw new MissingApiRoleError(scopes.join(', '));
    }
  }
}
