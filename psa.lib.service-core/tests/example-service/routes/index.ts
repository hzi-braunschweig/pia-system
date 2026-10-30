/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import getExampleBoom from './getExampleBoom';
import getExampleCausedByError from './getExampleCausedByError';
import getExampleError from './getExampleError';
import getExampleForProband from './getExampleForProband';
import getExampleForProfessional from './getExampleForProfessional';
import getExampleSpecificError from './getExampleSpecificError';

export const routes: ServerRoute[] = [
  getExampleForProband,
  getExampleForProfessional,
  getExampleError,
  getExampleCausedByError,
  getExampleSpecificError,
  getExampleBoom,
];
