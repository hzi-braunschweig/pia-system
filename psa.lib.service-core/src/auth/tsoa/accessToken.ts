/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import Hapi from '@hapi/hapi';
import { isArrayOfStrings } from '../../utils/typeGuards';

/**
 * The fields shared by every decoded token on a tsoa route: the `studies` the
 * caller may access and the `realm_access` roles used for scope checks.
 */
interface AccessTokenBase extends Record<string, unknown> {
  studies: string[];
  realm_access?: { roles: string[] };
}

/**
 * A token belonging to a real person (a proband or admin). Has a `username`.
 */
export interface UserAccessToken extends AccessTokenBase {
  username: string;
  locale?: string;
}

/**
 * A token belonging to a public-API client (a service account, not a person).
 * Has no `username`; its `studies` and roles come from the client's
 * configuration.
 */
export interface SystemAccessToken extends AccessTokenBase {
  username?: '';
}

/**
 * The decoded token available on a tsoa route as `request.user`. It is either a
 * {@link UserAccessToken} (a person) or a {@link SystemAccessToken} (a public-API
 * client). Call {@link isUserAccessToken} before relying on `username`.
 */
export type DecodedAccessToken = UserAccessToken | SystemAccessToken;

/**
 * Returns whether `payload` is a usable {@link DecodedAccessToken}, i.e. a
 * decoded JWT that carries a `studies` string array. Use it to validate a token
 * payload before trusting its fields.
 */
export function isDecodedAccessToken(
  payload: unknown
): payload is DecodedAccessToken {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'studies' in payload &&
    isArrayOfStrings((payload as Record<string, unknown>)['studies'])
  );
}

/**
 * Returns whether the token belongs to a real person rather than a public-API
 * client. Narrow with this before reading `username`:
 *
 * ```ts
 * if (isUserAccessToken(request.user)) {
 *   doSomethingWith(request.user.username);
 * }
 * ```
 */
export function isUserAccessToken(
  token: DecodedAccessToken
): token is UserAccessToken {
  return typeof token.username === 'string' && token.username.length > 0;
}

/**
 * Returns whether the token belongs to a public-API client (a service account)
 * rather than a real person — i.e. it carries no `username`.
 *
 * ```ts
 * if (!isSystemAccessToken(request.user)) {
 *   throw new InvalidAuthorizationTokenError();
 * }
 * ```
 */
export function isSystemAccessToken(
  token: DecodedAccessToken
): token is SystemAccessToken {
  return token.username === undefined || token.username === '';
}

/**
 * A request on a tsoa route, with the authenticated token exposed as `user`.
 * Annotate a controller's `@Request()` parameter with this to read the caller's
 * `studies`, roles and (for user tokens) `username`. If the Tokentype is defined
 * by the TsoaAuthenticator you can use the type parameter to narrow the type of the request.
 */
export interface AuthenticatedRequest<
  T extends DecodedAccessToken = DecodedAccessToken
> extends Hapi.Request {
  user: T;
}
