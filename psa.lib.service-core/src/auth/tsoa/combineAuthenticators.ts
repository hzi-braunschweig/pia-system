/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { HapiAuthentication, TsoaAuthenticator } from './tsoaAuthenticator';

/**
 * Combines several authenticators into the single `hapiAuthentication` a service
 * exports. Each request is handled by the authenticator whose `securityName`
 * matches the route's `@Security(...)`. Use this when one service has routes
 * secured by more than one scheme (e.g. proband, admin and public API):
 *
 * @example
 * export const hapiAuthentication = combineAuthenticators(
 *   new ProbandApiAuthenticator(config.servers.authserver.probandTokenIntrospectionClient),
 *   new PublicApiAuthenticator(config.servers.authserver.adminTokenIntrospectionClient),
 *   new AdminApiAuthenticator(config.servers.authserver.adminTokenIntrospectionClient),
 * );
 *
 * @throws if two of the given authenticators use the same `securityName`.
 */
export function combineAuthenticators(
  ...authenticators: TsoaAuthenticator[]
): HapiAuthentication {
  const bySecurityName = new Map<string, TsoaAuthenticator>();
  for (const authenticator of authenticators) {
    if (bySecurityName.has(authenticator.securityName)) {
      throw new Error(
        `Duplicate authenticator for security name "${authenticator.securityName}"`
      );
    }
    bySecurityName.set(authenticator.securityName, authenticator);
  }

  // async so an unknown securityName surfaces as a rejected promise (tsoa
  // handles auth failures via .catch), not a synchronous throw.
  return async (request, securityName, scopes) => {
    const authenticator = bySecurityName.get(securityName);
    if (!authenticator) {
      throw new Error(`Unknown security configuration "${securityName}"`);
    }
    return authenticator.authenticate(request, securityName, scopes);
  };
}
