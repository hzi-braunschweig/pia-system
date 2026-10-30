/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { HttpErrorResponse } from '@angular/common/http';

/** Shape of the JSON body a PIA service returns for a known, coded error. */
export interface SpecificHttpErrorBody {
  error: string;
  errorCode: string;
  message: string;
  statusCode: number;
}

/**
 * An `HttpErrorResponse` whose `error` body is a typed `SpecificHttpErrorBody`.
 * `HttpErrorResponse.error` is `any`, so it is replaced here (rather than
 * intersected, which would keep `any`) to give callers a typed `error`.
 */
export type SpecificHttpError = Omit<HttpErrorResponse, 'error'> & {
  error: SpecificHttpErrorBody;
};

export function isSpecificHttpError(err: unknown): err is SpecificHttpError {
  if (!(err instanceof HttpErrorResponse)) {
    return false;
  }
  const body = err.error as Partial<SpecificHttpErrorBody> | null;
  return (
    typeof body?.error === 'string' &&
    typeof body.errorCode === 'string' &&
    typeof body.message === 'string' &&
    typeof body.statusCode === 'number'
  );
}
