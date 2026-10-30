/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Boom } from '@hapi/boom';
import type { StudyName } from '@pia/lib-publicapi';

import {
  InvalidAuthorizationTokenError,
  MissingApiRoleError,
  publicApiSecurity,
} from '@pia/lib-service-core';
import { StatusCodes } from 'http-status-codes';
import {
  Controller,
  Example,
  Get,
  Path,
  Response,
  Route,
  Security,
  SuccessResponse,
  Tags,
} from 'tsoa';
import { StudyNotFoundError } from '../../errors';
import { AnswerStatus, ExportBoolean } from '../../models/csvExportRows';
import { QuestionaireAnswersDto } from './dtos/QuestionaireAnswersDto';
import { AnswersExport } from '../../interactors/public/answersExport';
import { JsonArrayTransform } from '../../services/transformStreams/jsonArrayTransform';

const MDAT = 'public-api-mdat';

@Route('public/studies/{studyName}/questionnaire/{identifier}')
@Tags('Questionnaires')
export class QuestionnaireController extends Controller {
  /**
   * Get questionnaire answers
   *
   * @param studyName Name of the study
   * @param identifier ID of the questionnaire
   */
  @SuccessResponse(StatusCodes.OK)
  @Example<QuestionaireAnswersDto[]>([
    {
      participant: 'pia-123456789',
      is_test_participant: ExportBoolean.false,
      questionnaire_name: 'Demografie',
      questionnaire_id: 42,
      questionnaire_version: 1,
      questionnaire_cycle: 1,
      questionnaire_date_of_issue: '2025-10-09T08:00:00+00:00',
      answer_date: '2021-09-03T10:13:12+00:00',
      answer_status: AnswerStatus.FinalParticipantAnswer,
      answers: {
        '165_Dem_v1_q1_1': 0,
        '165_Dem_v1_q2_1': 1972,
        '165_Dem_v1_q3_1': 1,
        '165_Dem_v1_q4_1': 0,
      },
    },
  ])
  @Response<InvalidAuthorizationTokenError>(
    StatusCodes.UNAUTHORIZED,
    'Unauthorized'
  )
  @Response<MissingApiRoleError>(StatusCodes.FORBIDDEN, 'Forbidden')
  @Response<StudyNotFoundError>(StatusCodes.NOT_FOUND, 'Study does not exist')
  @Response<Error>(
    StatusCodes.INTERNAL_SERVER_ERROR,
    'An internal error occurred'
  )
  @Security(publicApiSecurity, [MDAT])
  @Get('answers')
  public async getQuestionnaireAnswers(
    @Path() studyName: StudyName,
    @Path() identifier: number
  ): Promise<QuestionaireAnswersDto[]> {
    try {
      const stream = await AnswersExport.exportQuestionnaire(
        studyName,
        identifier
      );
      this.setHeader('Content-Type', 'application/json');
      return JsonArrayTransform.streamJsonAsMimickedArray(stream);
    } catch (e: unknown) {
      if (e instanceof StudyNotFoundError) {
        throw this.createBoom(e, StatusCodes.NOT_FOUND);
      }
      console.error('ERROR', e);
      throw this.createBoom(
        new Error('An unknown error occurred'),
        StatusCodes.INTERNAL_SERVER_ERROR
      );
    }
  }

  private createBoom(exception: Error, statusCode: StatusCodes): Boom<unknown> {
    return new Boom(exception.message, { statusCode });
  }
}
