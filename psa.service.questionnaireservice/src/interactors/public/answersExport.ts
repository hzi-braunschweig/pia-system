/*
 * SPDX-FileCopyrightText: 2022 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { QuestionnaireInstance } from '../../entities/questionnaireInstance';
import { dataSourceExport } from '../../db';
import { CommonAnswersExport } from '../exports/commonAnswersExport';
import { pipeline } from 'node:stream/promises';
import { Stream } from 'node:stream';
import { AnswerExportItem } from '../../models/AnswerExportItem';
import { AnswersTransform } from '../../services/transformStreams/answersTransform';
import { UserFile } from '../../entities/userFile';
import { Questionnaire } from '../../entities/questionnaire';
import { StudyNotFoundError } from '../../errors';

class WritableStream<T> extends Stream.Writable {
  private readonly chunks: T[] = [];

  public constructor() {
    super({ objectMode: true });
  }

  public override _write(
    chunk: T,
    _encoding: BufferEncoding,
    callback: (error?: Error | null) => void
  ): void {
    this.chunks.push(chunk);
    callback();
  }

  public getData(): T[] {
    return this.chunks;
  }
}

export class AnswersExport {
  public static async exportQuestionnaireInstance(
    this: void,
    studyName: string,
    pseudonym: string,
    questionnaireInstanceId: number
  ): Promise<AnswerExportItem | undefined> {
    const questionnaireInstance = await dataSourceExport
      .getRepository(QuestionnaireInstance)
      .findOne({
        relations: {
          questionnaire: true,
        },
        where: {
          id: questionnaireInstanceId,
          pseudonym: pseudonym,
          studyId: studyName,
        },
      });
    if (
      !questionnaireInstance?.questionnaire ||
      questionnaireInstance.pseudonym !== pseudonym ||
      questionnaireInstance.studyId !== studyName
    ) {
      return undefined;
    }

    const questionnaire = questionnaireInstance.questionnaire;

    const metaInfo = await CommonAnswersExport.getQuestionnaireMetaInfo(
      questionnaire
    );
    const answersStream = await CommonAnswersExport.getAnswersStream({
      questionnaireId: questionnaire.id,
      questionnaireVersion: questionnaire.version,
      questionnaireInstanceId,
      probandPseudonyms: [pseudonym],
    });

    const transformStream = new AnswersTransform(
      metaInfo,
      AnswersExport.rawFileDataExport
    );

    const memoryStream = new WritableStream<AnswerExportItem>();

    await pipeline(answersStream, transformStream, memoryStream);

    const data = memoryStream.getData();
    const item = data[0];
    if (!item) {
      return undefined;
    }

    if (data.length !== 1) {
      throw new Error(
        `expected to get exactly one item for export but got ${data.length}`
      );
    }

    return item;
  }

  public static async exportQuestionnaire(
    this: void,
    studyName: string,
    identifier: number
  ): Promise<AnswersTransform> {
    const questionnaire = await dataSourceExport
      .getRepository(Questionnaire)
      .findOne({
        where: {
          id: identifier,
          studyId: studyName,
        },
      });

    if (!questionnaire) {
      console.warn(
        `failed to find questionnaire with id ${identifier} in study ${studyName}`
      );
      throw new StudyNotFoundError(studyName);
    }

    const metaInfo = await CommonAnswersExport.getQuestionnaireMetaInfo(
      questionnaire
    );
    const answersStream = await CommonAnswersExport.getAnswersStream({
      questionnaireId: questionnaire.id,
      questionnaireVersion: questionnaire.version,
    });

    const transformStream = new AnswersTransform(
      metaInfo,
      AnswersExport.rawFileDataExport
    );

    return answersStream.pipe(transformStream);
  }

  private static async rawFileDataExport(
    this: void,
    id: number
  ): Promise<string | null> {
    const file = await dataSourceExport.getRepository(UserFile).findOne({
      where: {
        id,
      },
    });
    if (!file) {
      return null;
    }
    return file.file;
  }
}
