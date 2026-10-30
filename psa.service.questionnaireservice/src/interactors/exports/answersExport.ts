/*
 * SPDX-FileCopyrightText: 2022 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { AbstractExportFeature } from './abstractExportFeature';
import { DateFormat, ExportUtilities } from '../../services/exportUtilities';
import { Questionnaire } from '../../entities/questionnaire';
import { CsvAnswersTransform } from '../../services/transformStreams/csvAnswersTransform';
import { CsvService } from '../../services/csvService';
import { UserFile } from '../../entities/userFile';
import { QuestionnaireInfo } from '../../models/questionnaireInfo';
import { pipeline } from 'node:stream/promises';
import { CommonAnswersExport } from './commonAnswersExport';
import { AnswersTransform } from '../../services/transformStreams/answersTransform';

const BASE64_ENCODING_MARK = ';base64,';

export class AnswersExport extends AbstractExportFeature {
  public async apply(): Promise<void> {
    const questionnaires = await this.getQuestionnaires();

    for (const questionnaire of questionnaires) {
      const metaInfo = await CommonAnswersExport.getQuestionnaireMetaInfo(
        questionnaire
      );
      const answersStream = await CommonAnswersExport.getAnswersStream({
        questionnaireVersion: questionnaire.version,
        questionnaireId: questionnaire.id,
        startDate: this.startDate,
        endDate: this.endDate,
        probandPseudonyms: this.probandPseudonyms,
      });

      const fileIds = new Set<number>();
      const answersTransformStream = new AnswersTransform(
        metaInfo,
        (id, fileName) => {
          fileIds.add(id);
          return Promise.resolve(ExportUtilities.composeFileName(id, fileName));
        }
      );

      const csvTransformStream = new CsvAnswersTransform();
      const csvStream = CsvService.stringify();

      const questionnaireName = ExportUtilities.sanitizeForFilename(
        questionnaire.name
      );
      const date = ExportUtilities.formatDate(
        new Date(),
        DateFormat.InFilename
      );

      this.archive.append(csvStream, {
        name: `answers/answers_${questionnaireName}_v${questionnaire.version}_${questionnaire.id}_${date}.csv`,
      });

      await pipeline(
        answersStream,
        answersTransformStream,
        csvTransformStream,
        csvStream
      );

      await this.attachFilesToZip(fileIds);
    }
  }

  private async getQuestionnaires(): Promise<QuestionnaireInfo[]> {
    let questionnaireWhere = '';

    if (this.options.questionnaires) {
      questionnaireWhere = this.options.questionnaires
        .map((q) => `(${+q.id},${+q.version})`)
        .join(',');
      questionnaireWhere = `AND (q.id, q.version) IN (${questionnaireWhere})`;
    }

    return (await this.dbPool
      .getRepository(Questionnaire)
      .createQueryBuilder('q')
      .select(['q.id id', 'q.name "name"', 'q.version "version"'])
      .where(
        `q.study_id = :studyId AND
                qi.id IS NOT NULL
                ${questionnaireWhere}`,
        {
          studyId: this.options.study_name,
        }
      )
      .leftJoin(
        'questionnaire_instances',
        'qi',
        `
        qi.questionnaire_id = q.id AND 
        qi.questionnaire_version = q.version AND
        qi.user_id IN (:...probands)
      `,
        {
          probands: this.probandPseudonyms,
        }
      )
      .groupBy('q.id, q.version')
      .addOrderBy('version', 'ASC')
      .execute()) as QuestionnaireInfo[];
  }

  private async attachFilesToZip(fileIds: Set<number>): Promise<void> {
    if (fileIds.size === 0) {
      return;
    }

    const ids = Array.from(fileIds.values());

    const userFiles = await this.dbPool
      .getRepository(UserFile)
      .createQueryBuilder()
      .select(['id', 'file_name', 'file'])
      .where('id IN (:...ids)', { ids })
      .stream();

    for await (const userFile of userFiles) {
      const file = userFile as {
        id: number;
        file_name: string | null;
        file: string;
      };

      const base64EncodingMarkIndex = file.file.indexOf(BASE64_ENCODING_MARK);
      if (base64EncodingMarkIndex !== -1) {
        const fileData = Buffer.from(
          file.file.substring(
            base64EncodingMarkIndex + BASE64_ENCODING_MARK.length
          ),
          'base64'
        );
        const filename = ExportUtilities.composeFileName(
          file.id,
          file.file_name
        );

        this.archive.append(fileData, {
          name: `files/${filename}`,
        });
      }
    }
  }
}
