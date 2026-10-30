/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Lifecycle } from '@hapi/hapi';
import { ProbandsInteractor } from '../interactors/probandsInteractor';
import {
  CreateIDSProbandRequest,
  CreateProbandRequest,
} from '../models/proband';
import { ProbandSelfDeletionType } from '../services/probandService';

export class ProbandsHandler {
  public static getAll: Lifecycle.Method = async (request) => {
    return await ProbandsInteractor.getAllProbandsOfStudy(
      request.params['studyName']!
    );
  };

  public static readonly getExport: Lifecycle.Method = async (request) => {
    const csv = await ProbandsInteractor.getExport(
      request.params['studyName']!
    );

    return {
      probandsExport: csv,
    };
  };

  /**
   * Creates the proband if it does not exist
   */
  public static createProband: Lifecycle.Method = async (request) => {
    return await ProbandsInteractor.createProband(
      request.params['studyName']!,
      request.payload as CreateProbandRequest
    );
  };

  /**
   * Creates the ids proband if it does not exist
   */
  public static createIDSProband: Lifecycle.Method = async (request) => {
    const { ids } = request.payload as CreateIDSProbandRequest;

    await ProbandsInteractor.createIDSProband(
      request.params['studyName']!,
      ids
    );
    return null;
  };

  public static deleteAccount: Lifecycle.Method = async (request) => {
    return await ProbandsInteractor.deleteAccount(
      request.auth.credentials,
      request.params['pseudonym']!,
      request.query['deletionType'] as ProbandSelfDeletionType
    );
  };
}
