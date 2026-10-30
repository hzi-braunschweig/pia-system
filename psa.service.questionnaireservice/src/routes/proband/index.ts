/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import deleteAnswer from './deleteAnswer';
import deleteQueue from './deleteQueue';
import getAnswers from './getAnswers';
import getFile from './getFile';
import getQuestionnaireInstance from './getQuestionnaireInstance';
import getQuestionnaireInstances from './getQuestionnaireInstances';
import getQueues from './getQueues';
import getStudy from './getStudy';
import getStudyAddresses from './getStudyAddresses';
import getStudyWelcomeText from './getStudyWelcomeText';
import postAnswers from './postAnswers';
import putQuestionnaireInstance from './putQuestionnaireInstance';

export const probandRoutes: ServerRoute[] = [
  deleteAnswer,
  deleteQueue,
  getAnswers,
  getFile,
  getQuestionnaireInstance,
  getQuestionnaireInstances,
  getQueues,
  getStudy,
  getStudyAddresses,
  getStudyWelcomeText,
  postAnswers,
  putQuestionnaireInstance,
];
