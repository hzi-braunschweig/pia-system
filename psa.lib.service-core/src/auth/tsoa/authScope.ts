/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ApiRole } from './apiPermissions';
import { RealmRole } from '../shared/realmRole';
import { SystemAccessToken, DecodedAccessToken } from './accessToken';

/**
 * The kind of scope that goes with a given token: public-API clients
 * ({@link SystemAccessToken}) are authorized by {@link ApiRole}s, real users by
 * {@link RealmRole}s. An authenticator parameterized over its token type `T`
 * thereby accepts only the scopes that match it.
 */
export type ScopeFor<T extends DecodedAccessToken> = T extends SystemAccessToken
  ? ApiRole
  : RealmRole;
