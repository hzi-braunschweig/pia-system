/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Lifecycle, Request } from '@hapi/hapi';

import { StudiesInteractor } from '../interactors/studiesInteractor';
import { RESTPresenter } from '../services/RESTPresenter';

/**
 * @deprecated remaining proband API routes will be moved to the userservice in the future
 * @see https://confluence.sormas-tools.de/pages/viewpage.action?pageId=12978804
 */
export class StudiesHandler {
  /**
   * @description gets the study if the proband has access
   */
  public static getOneForProband: Lifecycle.Method = async (
    request: Request
  ) => {
    const study = await StudiesInteractor.getStudyForProband(
      request.params['studyName']!
    );
    return RESTPresenter.presentStudy(study);
  };

  /**
   * @description gets the study welcome text if the proband has access
   */
  public static getStudyWelcomeText: Lifecycle.Method = async (
    request: Request
  ) => {
    const welcomeText = await StudiesInteractor.getStudyWelcomeText(
      request.params['studyName']!
    );
    return RESTPresenter.presentStudyWelcomeText(welcomeText);
  };

  /**
   * @description gets the study access if the proband has access
   */
  public static getStudyAddresses: Lifecycle.Method = async (
    request: Request
  ) => {
    return StudiesInteractor.getStudyAddresses(request.auth.credentials);
  };
}
