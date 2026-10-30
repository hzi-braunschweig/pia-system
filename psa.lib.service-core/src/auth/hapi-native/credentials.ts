/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { AuthCredentials } from '@hapi/hapi';

/**
 * The extra credentials of a token, filled by the hapi keycloak plugin.
 * @see ./registerAuthStrategies.ts userInfo
 */
export interface CredentialsExtra extends Record<string, unknown> {
  username: string;
  studies: string[];
  locale?: string;
}

/**
 * The `request.auth.credentials` available on a native hapi route (one secured
 * by a `jwt-*` auth strategy). Use `scope` for role checks via
 * {@link hasRealmRole}; use `studies` for study-access checks.
 */
export type RequestAuthCredentials = CredentialsExtra & AuthCredentials;
