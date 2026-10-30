/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable security/detect-object-injection,security/detect-non-literal-fs-filename,@typescript-eslint/no-magic-numbers */

import chai, { expect } from 'chai';
import chaiHttp from 'chai-http';

import { cleanup, setup } from '../exportContent.spec.data/setup.helper';
import { Server } from '../../../src/server';
import { AnswersExport } from '../../../src/interactors/public/answersExport';
import { AnswerExportItem } from '../../../src/models/AnswerExportItem';
import { AnswerStatus, ExportBoolean } from '../../../src/models/csvExportRows';

chai.use(chaiHttp);

describe('answer export for public api', () => {
  before(async () => {
    await Server.init();
    await setup();
  });

  after(async () => {
    await Server.stop();
    await cleanup();
  });

  it('should export single questionnaire instances', async () => {
    const result = await AnswersExport.exportQuestionnaireInstance(
      'Answers Export',
      'answ-01',
      110101
    );
    const expected: AnswerExportItem = {
      participant: 'answ-01',
      is_test_participant: ExportBoolean.false,
      answer_date: '2022-12-09T07:57:59+00:00',
      answer_status: AnswerStatus.FinalParticipantAnswer,
      questionnaire_cycle: 1,
      questionnaire_id: 100000,
      questionnaire_version: 1,
      questionnaire_date_of_issue: '2022-12-07T06:00:00+00:00',
      answers: {
        '100000_AE1_v1_q1_1': 1,
        '100000_AE1_v1_q1_10': '2021-06-08T15:11:17+00:00',
        '100000_AE1_v1_q1_2_1_Keine Angabe': -7777,
        '100000_AE1_v1_q1_2_2_Ja': '1',
        '100000_AE1_v1_q1_2_3_Nein': '1',
        '100000_AE1_v1_q1_3': '49',
        '100000_AE1_v1_q1_4': 'Ältere Übere Öbere Faß àÀ',
        '100000_AE1_v1_q1_5': '2021-06-08',
        '100000_AE1_v1_q1_6': 1,
        '100000_AE1_v1_q1_7':
          'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
        '100000_AE1_v1_q1_8_ProbenID1': 'ANSW-1234567890',
        '100000_AE1_v1_q1_8_ProbenID2': 'ANSW-0987654321',
        '100000_AE1_v1_q1_9': 'PZN-5678',
      },
      questionnaire_name: 'AE1 Answer Export',
    };
    expect(result).to.deep.equal(expected);
  });
});
