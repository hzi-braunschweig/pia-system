/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import deleteAnswer from './deleteAnswer';
import deleteQuestionnaire from './deleteQuestionnaire';
import getAnswers from './getAnswers';
import getAnswersHistorical from './getAnswersHistorical';
import getFile from './getFile';
import getQuestionnaire from './getQuestionnaire';
import getQuestionnaireInstance from './getQuestionnaireInstance';
import getQuestionnaireInstancesForUser from './getQuestionnaireInstancesForUser';
import getQuestionnaires from './getQuestionnaires';
import patchQuestionnaire from './patchQuestionnaire';
import postAnswers from './postAnswers';
import postExport from './postExport';
import postQuestionnaire from './postQuestionnaire';
import postQuestionnaireImport from './postQuestionnaireImport';
import postRevisedQuestionnaire from './postRevisedQuestionnaire';
import putQuestionnaire from './putQuestionnaire';
import putQuestionnaireInstance from './putQuestionnaireInstance';

export const adminRoutes: ServerRoute[] = [
  deleteAnswer,
  deleteQuestionnaire,
  getAnswers,
  getAnswersHistorical,
  getFile,
  getQuestionnaire,
  getQuestionnaireInstance,
  getQuestionnaireInstancesForUser,
  getQuestionnaires,
  patchQuestionnaire,
  postAnswers,
  postExport,
  postQuestionnaire,
  postQuestionnaireImport,
  postRevisedQuestionnaire,
  putQuestionnaire,
  putQuestionnaireInstance,
];
