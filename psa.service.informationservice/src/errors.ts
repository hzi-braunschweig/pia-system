/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { SpecificError } from '@pia/lib-service-core';
import { StatusCodes } from 'http-status-codes';

/**
 * Raised when the external trust agency backend rejects our request with
 * HTTP 401 (expired or invalid bearer token).
 *
 * Translated into HTTP 503 Service Unavailable towards the client so that
 * the underlying authentication problem is not leaked.
 */
export class ExternalBackendUnauthorizedError extends SpecificError {
  public readonly statusCode = StatusCodes.SERVICE_UNAVAILABLE;
  public readonly errorCode = 'EXTERNAL_BACKEND_UNAUTHORIZED';
  public readonly message =
    'The external information backend rejected the request. Please try again later.';
}

/**
 * Raised when the external trust agency backend is unreachable (timeout,
 * connection refused, 5xx etc.).
 */
export class ExternalBackendUnavailableError extends SpecificError {
  public readonly statusCode = StatusCodes.SERVICE_UNAVAILABLE;
  public readonly errorCode = 'EXTERNAL_BACKEND_UNAVAILABLE';
  public readonly message =
    'The external information backend is currently unavailable. Please try again later.';
}

/**
 * Raised when the information portal is disabled for the participant's study.
 */
export class InformationPortalDisabledError extends SpecificError {
  public readonly statusCode = StatusCodes.FORBIDDEN;
  public readonly errorCode = 'INFORMATION_PORTAL_DISABLED';
  public readonly message =
    'The information portal is not enabled for this study.';
}
