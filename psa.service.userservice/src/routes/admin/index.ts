/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import deletePendingComplianceChange from './deletePendingComplianceChange';
import deletePendingDeletion from './deletePendingDeletion';
import deletePendingPartialDeletion from './deletePendingPartialDeletion';
import deletePendingStudyChange from './deletePendingStudyChange';
import deletePlannedProband from './deletePlannedProband';
import deleteStudyAccess from './deleteStudyAccess';
import deleteUser from './deleteUser';
import getPendingComplianceChange from './getPendingComplianceChange';
import getPendingComplianceChanges from './getPendingComplianceChanges';
import getPendingDeletion from './getPendingDeletion';
import getPendingDeletionForProbandId from './getPendingDeletionForProbandId';
import getPendingDeletionForSampleId from './getPendingDeletionForSampleId';
import getPendingDeletionForStudyId from './getPendingDeletionForStudyId';
import getPendingDeletions from './getPendingDeletions';
import getPendingPartialDeletion from './getPendingPartialDeletion';
import getPlannedProband from './getPlannedProband';
import getPlannedProbands from './getPlannedProbands';
import getProband from './getProband';
import getProbandByIDS from './getProbandByIDS';
import getProbands from './getProbands';
import getProbandsExport from './getProbandsExport';
import getProbandsToContact from './getProbandsToContact';
import getProfessionalAccounts from './getProfessionalAccounts';
import getStudies from './getStudies';
import getStudy from './getStudy';
import getStudyAccesses from './getStudyAccesses';
import getStudyWelcomeMail from './getStudyWelcomeMail';
import getStudyWelcomeText from './getStudyWelcomeText';
import patchProband from './patchProband';
import postIDSProband from './postIDSProband';
import postPendingComplianceChange from './postPendingComplianceChange';
import postPendingDeletion from './postPendingDeletion';
import postPendingPartialDeletion from './postPendingPartialDeletion';
import postPendingStudyChange from './postPendingStudyChange';
import postPlannedProbands from './postPlannedProbands';
import postProband from './postProband';
import postStudy from './postStudy';
import postStudyAccess from './postStudyAccess';
import postUser from './postUser';
import putPendingComplianceChange from './putPendingComplianceChange';
import putPendingDeletion from './putPendingDeletion';
import putPendingPartialDeletion from './putPendingPartialDeletion';
import putPendingStudyChange from './putPendingStudyChange';
import putProbandsToContact from './putProbandsToContact';
import putStudy from './putStudy';
import putStudyAccess from './putStudyAccess';
import putStudyWelcomeMail from './putStudyWelcomeMail';
import putStudyWelcomeText from './putStudyWelcomeText';

export const adminRoutes: ServerRoute[] = [
  deletePendingComplianceChange,
  deletePendingDeletion,
  deletePendingPartialDeletion,
  deletePendingStudyChange,
  deletePlannedProband,
  deleteStudyAccess,
  deleteUser,
  getPendingComplianceChange,
  getPendingComplianceChanges,
  getPendingDeletion,
  getPendingDeletionForProbandId,
  getPendingDeletionForSampleId,
  getPendingDeletionForStudyId,
  getPendingDeletions,
  getPendingPartialDeletion,
  getPlannedProband,
  getPlannedProbands,
  getProband,
  getProbandByIDS,
  getProbands,
  getProbandsExport,
  getProbandsToContact,
  getProfessionalAccounts,
  getStudies,
  getStudy,
  getStudyAccesses,
  getStudyWelcomeMail,
  getStudyWelcomeText,
  patchProband,
  postIDSProband,
  postPendingComplianceChange,
  postPendingDeletion,
  postPendingPartialDeletion,
  postPendingStudyChange,
  postPlannedProbands,
  postProband,
  postStudy,
  postStudyAccess,
  postUser,
  putPendingComplianceChange,
  putPendingDeletion,
  putPendingPartialDeletion,
  putPendingStudyChange,
  putProbandsToContact,
  putStudy,
  putStudyAccess,
  putStudyWelcomeMail,
  putStudyWelcomeText,
];
