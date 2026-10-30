/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { LabObservation } from './labObservation';

export interface LabResult {
  /**
   * @isInt
   */
  order_id?: number;
  performing_doctor?: string;
  lab_observations: LabObservation[];
}
