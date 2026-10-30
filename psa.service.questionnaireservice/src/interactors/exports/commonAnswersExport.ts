/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { dataSourceExport } from '../../db';

import {
  ColumnNameAnswerValue,
  ExportUtilities,
} from '../../services/exportUtilities';
import { Questionnaire } from '../../entities/questionnaire';
import { QuestionnaireMetaInfoRow } from '../../models/export/questionnaireMetaInfoRow';
import { AnswerType } from '../../models/answerOption';
import { ExportMetaInfo } from '../../models/export/exportMetaInfo';
import { ColumnMeta } from '../../models/export/columnMeta';
import { ColumnMetaInfo } from '../../models/export/columnMetaInfo';
import { QuestionnaireInfo } from '../../models/questionnaireInfo';
import { QuestionnaireInstance } from '../../entities/questionnaireInstance';
import { ReadStream } from 'node:fs';

const SAMPLE_COLUMNS_COUNT = 2;

export class CommonAnswersExport {
  public static async getAnswersStream(
    this: void,
    options: {
      questionnaireVersion?: number;
      questionnaireId: number;
      questionnaireInstanceId?: number;
      startDate?: Date;
      endDate?: Date;
      probandPseudonyms?: string[];
    }
  ): Promise<ReadStream> {
    return await dataSourceExport
      .getRepository(QuestionnaireInstance)
      .createQueryBuilder('qi')
      .select([
        'qi.id instance_id',
        'qi.user_id participant',
        'proband.is_test_proband is_test_participant',
        'qi.cycle "cycle"',
        'qi.date_of_issue date_of_issue',
        'COALESCE(qi.date_of_release_v2, qi.date_of_release_v1) answer_date',
        'qi.status answer_status',
        `json_agg(
            json_build_object(
              'question_id', answer.question_id, 
              'answer_option_id', answer.answer_option_id,
              'value', answer.value,
              'file_name', file.file_name,
              'file_id', file.id
            )
            ORDER BY question.position ASC, answer_option.position ASC
          ) answers`,
      ])
      .where(
        [
          ...(options.questionnaireInstanceId === undefined
            ? []
            : [`qi.id = :questionnaireInstanceId`]),
          `qi.questionnaire_id IN (:questionnaireId)`,
          ...(options.questionnaireVersion === undefined
            ? []
            : [`qi.questionnaire_version IN (:questionnaireVersion)`]),
          ...(options.startDate === undefined
            ? []
            : [`qi.date_of_issue >= :startDate`]),
          ...(options.endDate === undefined
            ? []
            : [`qi.date_of_issue <= :endDate`]),
          ...(options.probandPseudonyms === undefined
            ? []
            : [`qi.user_id IN (:...probandPseudonyms)`]),
          `qi.status != 'inactive'`,
        ].join(' AND '),
        {
          questionnaireInstanceId: options.questionnaireInstanceId,
          questionnaireId: options.questionnaireId,
          questionnaireVersion: options.questionnaireVersion,
          startDate: options.startDate,
          endDate: options.endDate,
          probandPseudonyms: options.probandPseudonyms,
        }
      )
      /**
       * The join collecting all answers has to handle questionnaire instances
       * where the release_version is 0, due to old data being written differently.
       * For newer data, qi.release_version should always match the answers versioning.
       */
      .leftJoin(
        'answers',
        'answer',
        `
      answer.questionnaire_instance_id = qi.id AND  
      (
        answer.versioning = qi.release_version OR 
        (
          answer.versioning = 1 AND qi.status = 'released_once' AND qi.release_version = 0 OR 
          answer.versioning = 2 AND qi.status = 'released_twice' AND qi.release_version = 0
        )
      ) AND 
      qi.status IN ('released_twice','released_once', 'released')
      `
      )
      .leftJoin(
        'answer_options',
        'answer_option',
        'answer_option.id = answer.answer_option_id'
      )
      .leftJoin('questions', 'question', 'question.id = answer.question_id')
      .leftJoin('user_files', 'file', 'answer.value = file.id::text')
      .leftJoin('probands', 'proband', 'proband.pseudonym = qi.user_id')
      .groupBy('qi.id, proband.pseudonym')
      .addOrderBy('qi.cycle', 'ASC')
      .addOrderBy('qi.user_id', 'ASC')
      .stream();
  }

  public static async getQuestionnaireMetaInfo(
    this: void,
    questionnaire: QuestionnaireInfo
  ): Promise<ExportMetaInfo> {
    const metaInfoResult: QuestionnaireMetaInfoRow[] = (await dataSourceExport
      .getRepository(Questionnaire)
      .createQueryBuilder('questionnaire')
      .select([
        'questionnaire.id questionnaire_id',
        'questionnaire.version questionnaire_version',
        'questionnaire.name questionnaire_name',
        'json_agg(questionnaire_condition.*) questionnaire_condition',

        'question.id question_id',
        'question.variable_name question_variable_name',
        'question.position question_position',
        'question.is_mandatory question_is_mandatory',
        'json_agg(question_condition.*) question_condition',

        'answerOption.id answerOption_id',
        'answerOption.text answerOption_text',
        'answerOption.answer_type_id answerOption_type_id',
        'answerOption.position answerOption_position',
        'answerOption.values answerOption_values',
        'answerOption.values_code answerOption_value_code',
        'answerOption.variable_name answerOption_variable_name',
        'json_agg(answeroption_condition.*) answeroption_condition',
      ])
      .where(
        `
              questionnaire.id = :id AND
              questionnaire.version = :version
              `,
        { id: questionnaire.id, version: questionnaire.version }
      )
      .leftJoin('questionnaire.questions', 'question')
      .leftJoin('questionnaire.condition', 'questionnaire_condition')
      .leftJoin('question.condition', 'question_condition')
      .leftJoin('question.answerOptions', 'answerOption')
      .leftJoin('answerOption.condition', 'answeroption_condition')
      .addOrderBy('questionnaire.name', 'ASC')
      .addOrderBy('questionnaire.version', 'ASC')
      .addOrderBy('question.position', 'ASC')
      .addOrderBy('answerOption.position', 'ASC')
      .groupBy(
        'questionnaire.id, question.id, answerOption.id, questionnaire.version, question.position, questionnaire.name, answerOption.position'
      )
      .execute()) as QuestionnaireMetaInfoRow[];

    const metaInfo: ExportMetaInfo = {
      id: questionnaire.id,
      version: questionnaire.version,
      name: questionnaire.name,
      condition: metaInfoResult[0]?.questionnaire_condition[0] ?? null,
      questions: new Map(),
      columns: [],
    };

    for (const row of metaInfoResult) {
      if (!metaInfo.questions.has(row.question_id)) {
        metaInfo.questions.set(row.question_id, {
          condition: row.question_condition[0],
          isMandatory: row.question_is_mandatory,
          position: row.question_position,
          variableName: row.question_variable_name,
        });
      }

      const columnsMeta = CommonAnswersExport.createColumnsMetaDataForRow(
        row,
        CommonAnswersExport.createCommonColumnNameParams(row),
        CommonAnswersExport.createCommonColumnMetaInfo(row)
      );

      metaInfo.columns = [...metaInfo.columns, ...columnsMeta];
    }

    return metaInfo;
  }

  private static createCommonColumnMetaInfo(
    this: void,
    row: QuestionnaireMetaInfoRow
  ): ColumnMetaInfo {
    return {
      name: '',
      conditions: {
        answerOption: row.answeroption_condition[0] ?? null,
        question: row.question_condition[0] ?? null,
      },
      isMandatory: row.question_is_mandatory,
      position: row.answeroption_position,
      text: row.answeroption_text,
      variableName: row.question_variable_name,
      answerType: row.answeroption_type_id,
      answerOptionId: row.answeroption_id,
    };
  }

  private static createCommonColumnNameParams(
    this: void,
    row: QuestionnaireMetaInfoRow
  ): ColumnNameAnswerValue {
    return {
      questionVariableName: row.question_variable_name,
      questionPosition: row.question_position,
      questionnaireName: row.questionnaire_name,
      questionnaireId: row.questionnaire_id,
      questionnaireVersion: row.questionnaire_version,
      answerOptionVariableName: row.answeroption_variable_name,
      answerOptionPosition: row.answeroption_position,
      answerType: row.answeroption_type_id,
    };
  }

  private static createColumnsMetaDataForRow(
    this: void,
    row: QuestionnaireMetaInfoRow,
    rowColumnNameParams: ColumnNameAnswerValue,
    rowColumnMetaInfo: ColumnMetaInfo
  ): ColumnMeta[] {
    const columnsMeta: ColumnMeta[] = [];
    switch (row.answeroption_type_id) {
      case AnswerType.SingleSelect:
        CommonAnswersExport.createMetaDataSingleSelect(
          rowColumnNameParams,
          columnsMeta,
          rowColumnMetaInfo,
          row
        );
        break;
      case AnswerType.MultiSelect:
        CommonAnswersExport.createMetaDataMultiSelect(
          rowColumnNameParams,
          columnsMeta,
          rowColumnMetaInfo,
          row
        );
        break;
      case AnswerType.Sample:
        CommonAnswersExport.createColumnMetaDataSample(
          rowColumnNameParams,
          columnsMeta,
          rowColumnMetaInfo,
          row
        );
        break;
      case null:
        // an answer_type_id of null means, it is a question and not an answer_option
        break;
      default:
        CommonAnswersExport.createColumnMetaData(
          rowColumnNameParams,
          columnsMeta,
          rowColumnMetaInfo
        );
    }
    return columnsMeta;
  }

  private static createColumnMetaData(
    this: void,
    rowColumnNameParams: ColumnNameAnswerValue,
    columnsMeta: ColumnMeta[],
    rowColumnMetaInfo: ColumnMetaInfo
  ): void {
    const columnName =
      ExportUtilities.composeColumnNameAnswerOption(rowColumnNameParams);
    columnsMeta.push({ ...rowColumnMetaInfo, name: columnName });
  }

  private static createColumnMetaDataSample(
    this: void,
    rowColumnNameParams: ColumnNameAnswerValue,
    columnsMeta: ColumnMeta[],
    rowColumnMetaInfo: ColumnMetaInfo,
    row: QuestionnaireMetaInfoRow
  ): void {
    for (let pos = 1; pos <= SAMPLE_COLUMNS_COUNT; pos++) {
      const columnName = ExportUtilities.composeColumnNameAnswerValue({
        ...rowColumnNameParams,
        answerValueSampleId: pos,
      });
      columnsMeta.push({
        ...rowColumnMetaInfo,
        answerType: row.answeroption_type_id,
        name: columnName,
        sampleId: pos,
      });
    }
  }

  private static createMetaDataMultiSelect(
    this: void,
    rowColumnNameParams: ColumnNameAnswerValue,
    columnsMeta: ColumnMeta[],
    rowColumnMetaInfo: ColumnMetaInfo,
    row: QuestionnaireMetaInfoRow
  ): void {
    row.answeroption_values.forEach((value, index) => {
      const columnName = ExportUtilities.composeColumnNameAnswerValue({
        ...rowColumnNameParams,
        answerValuePosition: index + 1,
        answerValueText: value,
      });
      columnsMeta.push({
        ...rowColumnMetaInfo,
        answerType: row.answeroption_type_id,
        name: columnName,
        value,
        // eslint-disable-next-line security/detect-object-injection
        code: row.answeroption_value_code[index] ?? null,
      });
    });
  }

  private static createMetaDataSingleSelect(
    this: void,
    rowColumnNameParams: ColumnNameAnswerValue,
    columnsMeta: ColumnMeta[],
    rowColumnMetaInfo: ColumnMetaInfo,
    row: QuestionnaireMetaInfoRow
  ): void {
    const columnName =
      ExportUtilities.composeColumnNameAnswerOption(rowColumnNameParams);
    columnsMeta.push({
      ...rowColumnMetaInfo,
      name: columnName,
      answerType: row.answeroption_type_id,
      values: row.answeroption_values,
      codes: row.answeroption_value_code,
    });
  }
}
