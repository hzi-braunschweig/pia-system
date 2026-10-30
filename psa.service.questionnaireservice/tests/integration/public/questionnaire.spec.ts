/* eslint-disable @typescript-eslint/no-magic-numbers */
/*
 * SPDX-FileCopyrightText: 2024 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { AuthServerMock, AuthTokenMockBuilder } from '@pia/lib-service-core';
import chai, { expect } from 'chai';
import chaiHttp from 'chai-http';
import { StatusCodes } from 'http-status-codes';
import * as sinon from 'sinon';
import { createSandbox } from 'sinon';
import { userserviceClient } from '../../../src/clients/userserviceClient';
import { config } from '../../../src/config';
import { Server } from '../../../src/server';
import { publicApiMatchers } from './matchers';
import {
  cleanup,
  setup,
} from './questionnaireInstances.spec.data/setup.helper';
import { sprintPath } from './utilities';
import { QuestionaireAnswersDto } from '../../../src/controllers/public/dtos/QuestionaireAnswersDto';
import { AnswerStatus, ExportBoolean } from '../../../src/models/csvExportRows';

chai.use(chaiHttp);
chai.use(publicApiMatchers);

const apiClientHeader = AuthTokenMockBuilder.createAuthHeader({
  roles: ['public-api-mdat'],
  username: '',
  studies: ['Study A', 'Study B', 'DoesNotExist', 'Dev'], // has no access to Study X
});

const apiAddress = `http://localhost:${config.public.port}`;

const questionnaires = {
  StudyA: {
    stya0000000001: {
      questionnaire_a: {
        studyName: 'Study A',
        pseudonym: 'stya01-0000000001',
        questionnaireCustomName: 'questionnaire_a',
        instanceId: 100100,
        id: 100,
      },
      // has predefined answers up to release version 3
      questionnaire_b: {
        studyName: 'Study A',
        pseudonym: 'stya01-0000000001',
        questionnaireCustomName: 'questionnaire_b',
        instanceId: 110101,
        id: 110,
      },
      does_not_exist: {
        studyName: 'Study A',
        pseudonym: 'stya01-0000000001',
        questionnaireCustomName: 'does_not_exist',
        instanceId: 123,
      },
    },
  },
  StudyB: {
    styb0000000001: {
      questionnaire_a: {
        studyName: 'Study B',
        pseudonym: 'styb01-0000000001',
        questionnaireCustomName: 'questionnaire_a',
        instanceId: 200100,
        id: 200,
      },
      questionnaire_a_released_once: {
        studyName: 'Study B',
        pseudonym: 'styb01-0000000001',
        questionnaireCustomName: 'questionnaire_a',
        instanceId: 200101,
        id: 200,
      },
    },
  },
  StudyX: {
    styx0000000001: {
      questionnaire_a: {
        studyName: 'Study X',
        pseudonym: 'styx01-0000000001',
        questionnaireCustomName: 'questionnaire_a',
        instanceId: 123,
        id: 10000000,
      },
    },
  },
  DoesNotExist: {
    DoesNotExist0000000001: {
      questionnaire_a: {
        studyName: 'DoesNotExist',
        pseudonym: 'doesnotexist-0000000001',
        questionnaireCustomName: 'questionnaire_a',
        instanceId: 123,
        id: 10000000,
      },
    },
  },
};

const pathQuestionnaire = '/public/studies/{studyName}/questionnaire';
const pathIdentifier = '/{id}';
const pathQuestionnaireAnswers =
  pathQuestionnaire + pathIdentifier + '/answers';

describe(pathQuestionnaire, () => {
  const http = chai.request(apiAddress);
  const testSandbox = createSandbox();

  let userserviceClientStub: sinon.SinonStub;

  before(async function () {
    await Server.init();
  });

  after(async function () {
    await Server.stop();
  });

  beforeEach(async function () {
    userserviceClientStub = sinon
      .stub(userserviceClient, 'getStudy')
      .callsFake(async (name) =>
        Promise.resolve({
          proband_realm_group_id: 'abc-def',
          description: '',
          has_open_self_registration: false,
          max_allowed_accounts_count: null,
          accounts_count: 0,
          has_rna_samples: true,
          address: '',
          sample_suffix_length: 10,
          sample_prefix: 'SAMPLE',
          has_answers_notify_feature: false,
          has_answers_notify_feature_by_mail: false,
          has_compliance_opposition: false,
          has_four_eyes_opposition: false,
          has_partial_opposition: false,
          has_total_opposition: false,
          has_logging_opt_in: false,
          has_information_portal_enabled: false,
          has_required_totp: false,
          pseudonym_prefix: 'DEV',
          pseudonym_suffix_length: 8,
          hub_email: '',
          name,
          pendingStudyChange: null,
          pm_email: '',
          status: 'active',
        })
      );

    AuthServerMock.adminRealm().returnValid();
    await setup();
  });

  afterEach(async function () {
    userserviceClientStub.restore();
    AuthServerMock.cleanAll();
    await cleanup();
    testSandbox.restore();
  });

  describe(`GET ${pathIdentifier}/answers`, () => {
    describe('should return 200', () => {
      it('for a valid request', async () => {
        const segments = questionnaires.StudyA.stya0000000001.questionnaire_b;

        // Act
        const response = await http
          .get(sprintPath(pathQuestionnaireAnswers, segments))
          .set(apiClientHeader)
          .send();

        // Assert
        expect(response).to.have.status(StatusCodes.OK);
        const body = response.body as QuestionaireAnswersDto[];
        const expected: QuestionaireAnswersDto[] = [
          {
            answer_status: AnswerStatus.InProgressAnswer,
            answers: {
              '110_Que_answer_option_1': -6666,
            },
            is_test_participant: ExportBoolean.false,
            participant: 'stya01-0000000001',
            questionnaire_cycle: 1,
            questionnaire_date_of_issue: '2024-01-19T06:00:00+00:00',
            questionnaire_id: 110,
            questionnaire_name: 'Questionnaire B',
            questionnaire_version: 1,
          },
          {
            answer_date: '2024-02-22T10:00:00+00:00',
            answer_status: AnswerStatus.ModifiableParticipantAnswer,
            answers: {
              '110_Que_answer_option_1': -9999,
            },
            is_test_participant: ExportBoolean.false,
            participant: 'styb01-0000000001',
            questionnaire_cycle: 1,
            questionnaire_date_of_issue: '2024-02-20T16:00:00+00:00',
            questionnaire_id: 110,
            questionnaire_name: 'Questionnaire B',
            questionnaire_version: 1,
          },
        ];
        expect(body).to.deep.equal(expected);
      });
    });

    describe('errors', () => {
      it('should return 401 if no auth token is appended', async () => {
        // Act
        const response = await http
          .get(
            sprintPath(
              pathQuestionnaireAnswers,
              questionnaires.StudyA.stya0000000001.questionnaire_a
            )
          )
          .send();

        // Assert
        expect(response).to.have.an.failWithInvalidToken();
      });

      it('should return 401 if auth token is invalid', async () => {
        // Arrange
        AuthServerMock.cleanAll();
        AuthServerMock.adminRealm().returnInvalid();

        // Act
        const response = await http
          .get(
            sprintPath(
              pathQuestionnaireAnswers,
              questionnaires.StudyA.stya0000000001.questionnaire_a
            )
          )
          .set(apiClientHeader)
          .send();

        // Assert
        expect(response).to.have.an.failWithInvalidToken();
      });

      it('should return 403 if API client does not have study access', async () => {
        const response = await http
          .get(
            sprintPath(
              pathQuestionnaireAnswers,
              questionnaires.StudyX.styx0000000001.questionnaire_a
            )
          )
          .set(apiClientHeader)
          .send();

        expect(response).to.have.failWithNoStudyAccessFor('Study X');
      });

      it('should return 404 if the study does not exist', async function () {
        const segments =
          questionnaires.DoesNotExist.DoesNotExist0000000001.questionnaire_a;

        userserviceClientStub.resolves(null);

        const response = await http
          .get(sprintPath(pathQuestionnaireAnswers, segments))
          .set(apiClientHeader)
          .send();

        expect(response).to.failWithStudyNotFound(segments.studyName);
      });
    });
  });
});
