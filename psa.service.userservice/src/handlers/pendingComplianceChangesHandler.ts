/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Lifecycle } from '@hapi/hapi';
import { PendingComplianceChangesInteractor } from '../interactors/pendingComplianceChangesInteractor';
import { PendingComplianceChangeRequest } from '../models/pendingComplianceChange';
import { handleError } from './handleError';

/**
 * @description HAPI Handler for pending compliance changes
 */
export class PendingComplianceChangesHandler {
  public static getOne: Lifecycle.Method = async (request) => {
    return PendingComplianceChangesInteractor.getPendingComplianceChange(
      request.auth.credentials,
      request.params['id']!
    ).catch(handleError);
  };

  public static getAllOfStudy: Lifecycle.Method = async (request) => {
    return PendingComplianceChangesInteractor.getPendingComplianceChanges(
      request.params['studyName']!
    ).catch(handleError);
  };

  public static createOne: Lifecycle.Method = async (request) => {
    return PendingComplianceChangesInteractor.createPendingComplianceChange(
      request.auth.credentials,
      request.payload as PendingComplianceChangeRequest
    ).catch(handleError);
  };

  public static updateOne: Lifecycle.Method = async (request) => {
    return PendingComplianceChangesInteractor.updatePendingComplianceChange(
      request.auth.credentials,
      request.params['id']!
    ).catch(handleError);
  };

  public static deleteOne: Lifecycle.Method = async (request) => {
    return PendingComplianceChangesInteractor.deletePendingComplianceChange(
      request.auth.credentials,
      request.params['id']!
    ).catch(handleError);
  };
}
