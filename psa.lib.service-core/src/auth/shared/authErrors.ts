/*
 * SPDX-FileCopyrightText: 2024 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { StatusCodes } from 'http-status-codes';
import { SpecificError } from '../../plugins/errorHandler';

/**
 * No bearer token was supplied, or it could not be validated. Maps to 401.
 */
export class InvalidAuthorizationTokenError extends SpecificError {
  public readonly statusCode = StatusCodes.UNAUTHORIZED;
  public readonly errorCode = 'INVALID_AUTHORIZATION_TOKEN';
  public readonly message = 'No or invalid authorization token provided';
}

/**
 * The token holds none of the API roles a route requires. Maps to 403.
 */
export class MissingApiRoleError extends SpecificError {
  public readonly statusCode = StatusCodes.FORBIDDEN;
  public readonly errorCode = 'MISSING_API_ROLE';
  public readonly message: string;

  public constructor(requiredApiRoles: string) {
    super();
    this.message = `Missing required role(s): ${requiredApiRoles}`;
  }
}

/**
 * The token holds none of the realm roles a route requires. Maps to 403.
 */
export class MissingPermissionError extends SpecificError {
  public readonly statusCode = StatusCodes.FORBIDDEN;
  public readonly errorCode = 'MISSING_PERMISSION';
}

/**
 * The caller has no access to the requested study. Maps to 403.
 */
export class MissingStudyAccessError extends SpecificError {
  public readonly statusCode = StatusCodes.FORBIDDEN;
  public readonly errorCode = 'MISSING_STUDY_ACCESS';
}

/**
 * A proband was expected to belong to exactly one study but does not. Maps to
 * 400.
 */
export class ProbandStudyError extends SpecificError {
  public readonly statusCode = StatusCodes.BAD_REQUEST;
  public readonly errorCode = 'PROBAND_STUDY_ERROR';
}
