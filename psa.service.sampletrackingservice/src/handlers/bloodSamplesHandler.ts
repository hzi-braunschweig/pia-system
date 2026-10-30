/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Request } from '@hapi/hapi';
import { handleError } from '../handleError';
import { BloodSamplesInteractor } from '../interactors/bloodSamplesInteractor';
import { BloodSample } from '../models/bloodSample';

export class BloodSamplesHandler {
  public static async getAllSamples(
    this: void,
    request: Request
  ): Promise<unknown> {
    return BloodSamplesInteractor.getAllBloodSamples(
      request.auth.credentials,
      request.params['pseudonym']!
    ).catch(handleError);
  }

  public static async getOneSample(
    this: void,
    request: Request
  ): Promise<unknown> {
    return BloodSamplesInteractor.getOneBloodSample(
      request.auth.credentials,
      request.params['pseudonym']!,
      request.params['sampleId']!
    ).catch(handleError);
  }

  /**
   * Returns single or more blood samples
   */
  public static async getSampleWithSampleID(
    this: void,
    request: Request
  ): Promise<unknown> {
    return BloodSamplesInteractor.getBloodSampleWithSampleID(
      request.auth.credentials,
      request.params['sampleId']!
    ).catch(handleError);
  }

  public static async createOneSample(
    this: void,
    request: Request
  ): Promise<unknown> {
    return BloodSamplesInteractor.createOneBloodSample(
      request.auth.credentials,
      request.params['pseudonym']!,
      request.payload as BloodSample
    ).catch(handleError);
  }

  public static async updateOneSample(
    this: void,
    request: Request
  ): Promise<unknown> {
    return BloodSamplesInteractor.updateOneBloodSample(
      request.auth.credentials,
      request.params['pseudonym']!,
      request.params['sampleId']!,
      request.payload as BloodSample
    ).catch(handleError);
  }
}
