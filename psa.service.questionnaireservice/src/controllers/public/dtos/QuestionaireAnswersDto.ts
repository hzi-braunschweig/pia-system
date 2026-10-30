/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { AnswerStatus, ExportBoolean } from '../../../models/csvExportRows';

export interface QuestionaireAnswersDto {
  participant: string;
  is_test_participant: ExportBoolean;
  questionnaire_name: string;
  /**
   * @isInt
   */
  questionnaire_id: number;
  /**
   * @isInt
   * @minimum 1
   */
  questionnaire_version: number;
  /**
   * @isInt
   * @minimum 1
   */
  questionnaire_cycle: number;
  /**
   * @format date-time
   */
  questionnaire_date_of_issue: string;
  /**
   * @format date-time
   */
  answer_date?: string;
  answer_status: AnswerStatus;
  answers: Record<string, string | number | boolean | null>;
}
