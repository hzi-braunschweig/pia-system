/*
 * SPDX-FileCopyrightText: 2022 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { CsvTransform } from './csvTransform';
import { AnswerExportItem } from '../../models/AnswerExportItem';
import { CsvAnswerRow } from '../../models/csvExportRows';

export class CsvAnswersTransform extends CsvTransform<
  AnswerExportItem,
  CsvAnswerRow
> {
  protected convertToCsvRow(
    row: AnswerExportItem
  ): Promise<CsvAnswerRow | undefined> {
    const {
      participant,
      is_test_participant,
      questionnaire_name,
      questionnaire_id,
      questionnaire_version,
      questionnaire_cycle,
      questionnaire_date_of_issue,
      answer_date,
      answer_status,
      answers,
    } = row;
    return Promise.resolve({
      participant,
      is_test_participant,
      questionnaire_name,
      questionnaire_id,
      questionnaire_version,
      questionnaire_cycle,
      questionnaire_date_of_issue,
      answer_date: answer_date ?? null,
      answer_status,
      ...answers,
    });
  }
}
