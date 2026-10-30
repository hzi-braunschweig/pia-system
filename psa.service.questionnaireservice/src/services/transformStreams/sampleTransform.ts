/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { NasalSwapSample } from '../../models/sample';
import { CsvSampleRow } from '../../models/csvExportRows';
import { CsvTransform } from './csvTransform';

export class SampleTransform extends CsvTransform<
  NasalSwapSample,
  CsvSampleRow
> {
  /**
   * Transforms a sample into a csv sample line object.
   */
  protected convertToCsvRow(sample: NasalSwapSample): CsvSampleRow {
    return {
      Proben_ID: sample.id,
      Bakt_Proben_ID: sample.dummy_sample_id ? sample.dummy_sample_id : '.',
      Proband:
        sample.ids?.toLowerCase() === sample.user_id ? '' : sample.user_id,
      IDS: sample.ids ?? '',
      Status: this.getStatus(sample),
      Bemerkung: sample.remark ? sample.remark : '.',
    };
  }

  private getStatus(sample: NasalSwapSample): string {
    if (sample.study_status === 'deleted') {
      return 'gelöscht';
    }
    if (sample.status === 'analyzed') {
      return 'analysiert';
    }
    if (sample.status === 'new') {
      return 'neu';
    }
    if (sample.status === 'sampled') {
      return 'genommen';
    }
    return '';
  }
}
