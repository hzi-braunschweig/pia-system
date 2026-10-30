/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { IsoTimestampString } from '../../../models/customTypes';

export interface LabObservation {
  /**
   * @isInt
   */
  name_id: number;

  name?: string;

  result_value?: string;

  comment?: string;

  date_of_analysis?: IsoTimestampString;

  date_of_delivery?: IsoTimestampString;

  date_of_announcement?: IsoTimestampString;

  lab_name?: string;

  material?: string;

  result_string?: string;

  unit?: string;

  other_unit?: string;

  kit_name?: string;
}
