# Authentication

PIA authenticates every request against [Keycloak](../psa.server.auth). There are
two realms — **proband** (participants) and **admin** (professional roles) — plus
a **public API** for external service-account clients.

PIA does not verify the JWT signature locally. Instead it asks Keycloak whether
the token is still valid via [token introspection](https://www.rfc-editor.org/rfc/rfc7662)
(`POST /protocol/openid-connect/token/introspect`). Keycloak replies with a JSON
body whose `active` field is `true` for a valid token and `false` for an expired,
revoked or unknown one — that response field is the source
of truth, read in [`isTokenValid`](../psa.lib.service-core/src/auth/tsoaAuthenticator.ts).

Two code paths exist, depending on how a route is built:

|                     | Native hapi routes                                                                                                                                         | tsoa routes                                                                                                                                                                                                      |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wiring              | [`registerAuthStrategies`](../psa.lib.service-core/src/auth/registerAuthStrategies.ts) registers the `keycloak-jwt` strategies `jwt-admin` / `jwt-proband` | each service's `auth.ts` exports `hapiAuthentication` (an authenticator instance's `authenticate` method, see [below](#wiring-a-service)), referenced as `routes.authenticationModule` in `tsoa.json`            |
| Token validation    | `hapi-auth-keycloak` plugin (introspection, cached)                                                                                                        | [`TsoaAuthenticator`](../psa.lib.service-core/src/auth/tsoaAuthenticator.ts) (introspection, not cached)                                                                                                         |
| Authenticators      | —                                                                                                                                                          | [`PublicApiAuthenticator`](../psa.lib.service-core/src/auth/publicApiAuthenticator.ts) (`jwt-public`); `ProbandApiAuthenticator` (`jwt-proband`) and `AdminApiAuthenticator` (`jwt-admin`) follow the same shape |
| Credentials live in | `request.auth.credentials` (typed via [`hapi-extension.ts`](../psa.lib.service-core/src/hapi-extension.ts))                                                | `request.user` (typed as [`AuthenticatedRequest`](../psa.lib.service-core/src/auth/authModel.ts))                                                                                                                |
| Roles read from     | `credentials.scope` (`realm:`-prefixed, see [`realmRole.ts`](../psa.lib.service-core/src/auth/realmRole.ts))                                               | `realm_access.roles` (raw)                                                                                                                                                                                       |

> Native hapi routes are deprecated; new endpoints should use tsoa.

These `jwt-*` strings are just identifiers; they carry no meaning in Keycloak
itself. On the **tsoa path**, a security name (e.g. `jwt-public`) links three
places that must use the same string:

1. `@Security('jwt-public', scopes)` on the controller — marks the route.
2. [`tsoa.json`](../psa.service.personaldataservice/tsoa.json) `spec.securityDefinitions['jwt-public']` —
   feeds the generated **OpenAPI document**: it _describes_ the scheme to API
   consumers (OAuth2 client-credentials flow, the realm's token URL, the
   available scopes). It only documents; it enforces nothing.
3. The authenticator (`securityName === 'jwt-public'`) wired via
   `tsoa.json` `routes.authenticationModule` (each service's `auth.ts`) — this is
   the actual **runtime** validation.

Note that `jwt-proband` and `jwt-admin` additionally name a **native hapi auth
strategy** (used via a route's `options.auth`), pointing at the same realm but
resolved by a different mechanism — not interchangeable with the tsoa scheme of
the same name. `jwt-public` exists only on the tsoa path (no native equivalent).

## Wiring a service

An authenticator is a configured object: construct it once with its realm's
introspection client and reuse the instance across requests. Its `authenticate`
method _is_ the `hapiAuthentication` callback:

```ts
// src/auth.ts
export const hapiAuthentication = new PublicApiAuthenticator(
  config.servers.authserver.adminTokenIntrospectionClient
).authenticate;
```

A service exposing routes for **more than one realm/scheme** still provides only
one `authenticationModule`. Combine the authenticators with
[`combineAuthenticators`](../psa.lib.service-core/src/auth/combineAuthenticators.ts),
which dispatches each call to the authenticator whose `securityName` matches:

```ts
// src/auth.ts — proband + admin + public API in one service
export const hapiAuthentication = combineAuthenticators(
  new ProbandApiAuthenticator(
    config.servers.authserver.probandTokenIntrospectionClient
  ),
  new PublicApiAuthenticator(
    config.servers.authserver.adminTokenIntrospectionClient
  ),
  new AdminApiAuthenticator(
    config.servers.authserver.adminTokenIntrospectionClient
  )
);
```

## tsoa route flow

Applies to all three tsoa authenticators — they differ only in the realm
(introspection client) and how `@Security` scopes are interpreted (API roles for
the public API, realm roles for proband/admin).

```mermaid
sequenceDiagram
    participant C as Client
    participant R as tsoa route (generated)
    participant A as TsoaAuthenticator
    participant K as Keycloak
    participant H as Controller

    C->>R: request + Bearer token
    R->>A: hapiAuthentication(request, securityName, scopes)
    A->>A: decode token + isDecodedAccessToken() guard
    A->>K: POST /token/introspect
    K-->>A: introspection response { active: bool }
    alt token invalid / inactive / malformed
        A-->>C: 401 INVALID_AUTHORIZATION_TOKEN
    end
    A->>A: assertStudyAccess (only if path param studyName present)
    A->>A: assertPermissions (token has any required scope?)
    alt missing study access
        A-->>C: 403 MISSING_STUDY_ACCESS
    else missing role
        A-->>C: 403 MISSING_API_ROLE
    end
    A-->>R: credentials
    R->>R: request.user = credentials
    R->>H: invoke controller
    H-->>C: response
```

## Native hapi route flow

```mermaid
sequenceDiagram
    participant C as Client
    participant R as hapi route with jwt-admin/jwt-proband strategy
    participant P as hapi-auth-keycloak
    participant K as Keycloak
    participant S as AssertStudyAccess plugin
    participant H as Handler

    C->>R: request + Bearer token
    R->>P: keycloak-jwt strategy
    P->>K: POST /token/introspect (cached)
    K-->>P: introspection response { active: bool }
    alt token invalid / inactive
        P-->>C: 401
    end
    P->>R: request.auth.credentials (roles mapped into scope)
    R->>R: access.scope check (e.g. 'realm:Forscher')
    opt route opts app.assertStudyAccess
        R->>S: onPreHandler
        S->>S: SysAdmin bypass, else studies includes studyName?
        alt no access
            S-->>C: 403 MISSING_STUDY_ACCESS
        end
    end
    R->>H: invoke handler
    H-->>C: response
```
