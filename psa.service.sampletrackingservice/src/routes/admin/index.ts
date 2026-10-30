/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import getBloodSample from './getBloodSample';
import getBloodSamples from './getBloodSamples';
import getBloodSampleWithSampleID from './getBloodSampleWithSampleID';
import getLaboratoryObservationNames from './getLaboratoryObservationNames';
import getLaboratoryResult from './getLaboratoryResult';
import getLaboratoryResults from './getLaboratoryResults';
import getLaboratoryResultTemplate from './getLaboratoryResultTemplate';
import getLaboratoryResultWithSampleID from './getLaboratoryResultWithSampleID';
import postBloodSample from './postBloodSample';
import postLaboratoryResult from './postLaboratoryResult';
import putBloodSample from './putBloodSample';
import putLaboratoryResult from './putLaboratoryResult';
import putLaboratoryResultTemplate from './putLaboratoryResultTemplate';

export const adminRoutes: ServerRoute[] = [
  getBloodSample,
  getBloodSamples,
  getBloodSampleWithSampleID,
  getLaboratoryObservationNames,
  getLaboratoryResult,
  getLaboratoryResults,
  getLaboratoryResultTemplate,
  getLaboratoryResultWithSampleID,
  postBloodSample,
  postLaboratoryResult,
  putBloodSample,
  putLaboratoryResult,
  putLaboratoryResultTemplate,
];
