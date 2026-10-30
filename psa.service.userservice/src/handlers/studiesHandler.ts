/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Lifecycle } from '@hapi/hapi';
import { StudiesInteractor } from '../interactors/studiesInteractor';
import { StudyWelcomeMailTemplateRequestDto } from '../models/studyWelcomeEmail';
import {
  StudyRequestParams,
  StudyRequestPayload,
} from '../routes/studyRequestValidators';

export class StudiesHandler {
  /**
   * @description gets the study if the user has access
   */
  public static readonly getOne: Lifecycle.Method<{
    Params: StudyRequestParams;
  }> = async (request) => {
    return await StudiesInteractor.getStudy(request.params.studyName);
  };

  /**
   * @description get all studies the user has access to
   */
  public static readonly getAll: Lifecycle.Method = async (request) => {
    return await StudiesInteractor.getStudies(request.auth.credentials);
  };

  /**
   * @description creates the study if the user has access
   */
  public static readonly createOne: Lifecycle.Method<{
    Payload: StudyRequestPayload;
  }> = async (request) => {
    return await StudiesInteractor.createStudy(request.payload);
  };

  /**
   * @description updates the study if the user has access
   */
  public static readonly updateOne: Lifecycle.Method<{
    Params: StudyRequestParams;
    Payload: StudyRequestPayload;
  }> = async (request) => {
    return await StudiesInteractor.updateStudy(
      request.params.studyName,
      request.payload
    );
  };

  /**
   * @description updates the study welcome text if the user has access
   */
  public static readonly updateStudyWelcomeText: Lifecycle.Method<{
    Params: StudyRequestParams;
    Payload: { welcome_text: string; language?: string };
  }> = async (request) => {
    return await StudiesInteractor.updateStudyWelcomeText(
      request.params.studyName,
      request.payload.welcome_text
    );
  };

  /**
   * @description gets the study welcome text if the user has access
   */
  public static readonly getStudyWelcomeText: Lifecycle.Method<{
    Params: StudyRequestParams;
  }> = async (request) => {
    return await StudiesInteractor.getStudyWelcomeText(
      request.params.studyName
    );
  };

  /**
   * @description updates the study welcome mail content
   */
  public static readonly updateStudyWelcomeMail: Lifecycle.Method<{
    Params: StudyRequestParams;
    Payload: StudyWelcomeMailTemplateRequestDto;
  }> = async (request) => {
    return await StudiesInteractor.updateStudyWelcomeMail(
      request.params.studyName,
      request.payload
    );
  };

  /**
   * @description gets the study welcome mail content
   */
  public static readonly getStudyWelcomeMail: Lifecycle.Method<{
    Params: StudyRequestParams;
  }> = async (request) => {
    return await StudiesInteractor.getStudyWelcomeMail(
      request.params.studyName
    );
  };
}
