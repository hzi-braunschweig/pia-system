/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import getComplianceAgree from './getComplianceAgree';
import getComplianceAgreeById from './getComplianceAgreeById';
import getComplianceAgreeByIdAsPdf from './getComplianceAgreeByIdAsPdf';
import getComplianceQuestionnairePlaceholder from './getComplianceQuestionnairePlaceholder';
import getCompliancesForProfessional from './getCompliancesForProfessional';
import getComplianceText from './getComplianceText';
import getComplianceTextEdit from './getComplianceTextEdit';
import postComplianceAgree from './postComplianceAgree';
import postComplianceQuestionnairePlaceholder from './postComplianceQuestionnairePlaceholder';
import postComplianceTextPreview from './postComplianceTextPreview';
import postExport from './postExport';
import putComplianceText from './putComplianceText';

export const adminRoutes: ServerRoute[] = [
  getComplianceAgree,
  getComplianceAgreeById,
  getComplianceAgreeByIdAsPdf,
  getComplianceQuestionnairePlaceholder,
  getCompliancesForProfessional,
  getComplianceText,
  getComplianceTextEdit,
  postComplianceAgree,
  postComplianceQuestionnairePlaceholder,
  postComplianceTextPreview,
  postExport,
  putComplianceText,
];
