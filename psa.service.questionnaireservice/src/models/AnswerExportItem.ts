/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  AnswerExportValue,
  AnswerStatus,
  ExportBoolean,
} from './csvExportRows';

export interface AnswerExportItem {
  participant: string;
  is_test_participant: ExportBoolean;
  questionnaire_name: string;
  questionnaire_id: number;
  questionnaire_version: number;
  questionnaire_cycle: number;
  questionnaire_date_of_issue: string;
  answer_date?: string;
  answer_status: AnswerStatus | null;
  answers: Record<string, AnswerExportValue>;
}
