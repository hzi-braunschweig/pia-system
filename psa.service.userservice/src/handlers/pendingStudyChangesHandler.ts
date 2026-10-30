/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Lifecycle } from '@hapi/hapi';
import { PendingStudyChangesInteractor } from '../interactors/pendingStudyChangesInteractor';
import { PendingStudyChangeRequest } from '../models/pendingStudyChange';

export class PendingStudyChangesHandler {
  /**
   * Creates the pending compliance change
   */
  public static createOne: Lifecycle.Method = async (request) => {
    return PendingStudyChangesInteractor.createPendingStudyChange(
      request.auth.credentials,
      request.payload as PendingStudyChangeRequest
    );
  };

  /**
   * Executes the pending compliance change
   */
  public static updateOne: Lifecycle.Method = async (request) => {
    return PendingStudyChangesInteractor.updatePendingStudyChange(
      request.auth.credentials,
      request.params['id'] as unknown as number
    );
  };

  /**
   * Deletes the pending compliance change
   */
  public static deleteOne: Lifecycle.Method = async (request) => {
    return PendingStudyChangesInteractor.deletePendingStudyChange(
      request.auth.credentials,
      request.params['id'] as unknown as number
    );
  };
}
