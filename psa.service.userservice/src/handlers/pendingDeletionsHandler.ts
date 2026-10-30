/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Lifecycle } from '@hapi/hapi';

import { PendingDeletionsInteractor } from '../interactors/pendingDeletionsInteractor';
import {
  PendingDeletionRequest,
  PendingDeletionType,
} from '../models/pendingDeletion';
import { handleError } from './handleError';

/**
 * @description HAPI Handler for pending deletions
 */
export class PendingDeletionsHandler {
  public static getOne: Lifecycle.Method = async (request) => {
    return PendingDeletionsInteractor.getPendingDeletion(
      request.auth.credentials,
      request.params['id'] as unknown as number
    );
  };

  public static getOneForProband: Lifecycle.Method = async (request) => {
    return PendingDeletionsInteractor.getPendingDeletionForProbandId(
      request.auth.credentials,
      request.params['pseudonym']!
    );
  };

  public static getOneForSampleId: Lifecycle.Method = async (request) => {
    return PendingDeletionsInteractor.getPendingDeletionForSampleId(
      request.auth.credentials,
      request.params['sampleId']!
    );
  };

  public static getOneForStudy: Lifecycle.Method = async (request) => {
    return PendingDeletionsInteractor.getPendingDeletionForStudy(
      request.auth.credentials,
      request.params['studyName']!
    );
  };

  public static getAllOfStudy: Lifecycle.Method = async (request) => {
    return PendingDeletionsInteractor.getPendingDeletions(
      request.params['studyName']!,
      request.query['type'] as PendingDeletionType
    ).catch(handleError);
  };

  public static createOne: Lifecycle.Method = async (request) => {
    return PendingDeletionsInteractor.createPendingDeletion(
      request.auth.credentials,
      request.payload as PendingDeletionRequest
    ).catch(handleError);
  };

  public static updateOne: Lifecycle.Method = async (request) => {
    await PendingDeletionsInteractor.updatePendingDeletion(
      request.auth.credentials,
      request.params['id'] as unknown as number
    );
    return null;
  };

  public static deleteOne: Lifecycle.Method = async (request) => {
    await PendingDeletionsInteractor.cancelPendingDeletion(
      request.auth.credentials,
      request.params['id'] as unknown as number
    );
    return null;
  };
}
