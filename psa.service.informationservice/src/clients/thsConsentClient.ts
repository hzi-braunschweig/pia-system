/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import fetch from 'node-fetch';
import type { RequestInit } from 'node-fetch';
import { StatusCodes } from 'http-status-codes';
import { config } from '../config';
import {
  ExternalBackendUnauthorizedError,
  ExternalBackendUnavailableError,
} from '../errors';
import {
  InformationPortalConsentResponse,
  informationPortalConsentResponseValidator,
} from '../models/informationPortal';

/**
 * HTTP client wrapping the external trust agency consent endpoint
 * (`GET /consent/{pseudonym}` against `THS_BASE_URL`).
 *
 * Translates upstream HTTP errors into the service-internal
 * `ExternalBackend*` error types. The pseudonym is never embedded in the
 * thrown errors so log lines emitted by the central error handler cannot leak
 * it.
 */
export class ThsConsentClient {
  public async fetchConsent(
    pseudonym: string
  ): Promise<InformationPortalConsentResponse> {
    const url = `${config.ths.baseUrl}/consent/${encodeURIComponent(
      pseudonym
    )}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.ths.timeoutMs);

    let response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${config.ths.bearerToken}`,
          Accept: 'application/json',
        },
        signal: controller.signal as RequestInit['signal'],
      });
    } catch {
      throw new ExternalBackendUnavailableError();
    } finally {
      clearTimeout(timer);
    }

    if (response.status === StatusCodes.UNAUTHORIZED) {
      throw new ExternalBackendUnauthorizedError();
    }
    if (!response.ok) {
      throw new ExternalBackendUnavailableError();
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new ExternalBackendUnavailableError();
    }

    // The payload comes from an external backend, so validate it against the
    // agreed schema before trusting it. Unknown fields are stripped.
    const result = informationPortalConsentResponseValidator.validate(body, {
      stripUnknown: true,
      abortEarly: false,
    });
    if (result.error) {
      console.error(
        `THS consent response failed schema validation: ${result.error.message}`
      );
      throw new ExternalBackendUnavailableError();
    }
    // `result` is now narrowed to the success branch, so `value` carries the
    // schema type instead of the union's `any` error-branch fallback.
    return result.value;
  }
}

export const thsConsentClient = new ThsConsentClient();
