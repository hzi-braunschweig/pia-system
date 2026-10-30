/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import getComplianceAgree from './getComplianceAgree';
import getComplianceAgreeNeeded from './getComplianceAgreeNeeded';
import getComplianceAgreePdf from './getComplianceAgreePdf';
import getComplianceText from './getComplianceText';
import getInternalComplianceActive from './getInternalComplianceActive';
import postComplianceAgree from './postComplianceAgree';

export const probandRoutes: ServerRoute[] = [
  getComplianceAgree,
  getComplianceAgreeNeeded,
  getComplianceAgreePdf,
  getComplianceText,
  getInternalComplianceActive,
  postComplianceAgree,
];
