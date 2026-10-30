/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import getQuestionnaire from './getQuestionnaire';
import getQuestionnaireAnswers from './getQuestionnaireAnswers';
import getQuestionnaireInstance from './getQuestionnaireInstance';
import getQuestionnaireInstanceAnswers from './getQuestionnaireInstanceAnswers';
import getQuestionnaireInstancesForProband from './getQuestionnaireInstancesForProband';
import postQuestionnaireInstances from './postQuestionnaireInstances';

export const internalRoutes: ServerRoute[] = [
  getQuestionnaire,
  getQuestionnaireAnswers,
  getQuestionnaireInstance,
  getQuestionnaireInstanceAnswers,
  getQuestionnaireInstancesForProband,
  postQuestionnaireInstances,
];
