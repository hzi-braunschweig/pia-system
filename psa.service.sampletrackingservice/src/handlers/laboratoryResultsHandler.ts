/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { LaboratoryResultsInteractor } from '../interactors/laboratoryResultsInteractor';
import { TemplatePipelineService } from '../services/templatePipelineService';

import { badRequest } from '@hapi/boom';
import { Request } from '@hapi/hapi';
import { userserviceClient } from '../clients/userserviceClient';
import { handleError } from '../handleError';
import { LabResult } from '../models/LabResult';
import { LabResultTemplateService } from '../services/labResultTemplateService';

export class LaboratoryResultsHandler {
  public static async getAllResults(
    this: void,
    request: Request
  ): Promise<unknown> {
    return LaboratoryResultsInteractor.getAllLaboratoryResults(
      request.auth.credentials,
      request.params['pseudonym']!
    ).catch(handleError);
  }

  public static async getOneResult(
    this: void,
    request: Request
  ): Promise<unknown> {
    const pseudonym = request.params['pseudonym']!;
    const labResult = await LaboratoryResultsInteractor.getOneLaboratoryResult(
      request.auth.credentials,
      pseudonym,
      request.params['resultId']!
    ).catch(handleError);

    if (request.headers['accept'] === 'text/html') {
      const study = await userserviceClient.getStudyOfProband(pseudonym);
      if (!study) {
        throw badRequest('proband has no study');
      }

      return TemplatePipelineService.generateLaboratoryResult(
        labResult,
        await LabResultTemplateService.getTemplate(study)
      );
    } else {
      return labResult;
    }
  }

  public static async getOneResultWitSampleID(
    this: void,
    request: Request
  ): Promise<unknown> {
    return LaboratoryResultsInteractor.getLaboratoryResultWithSampleID(
      request.auth.credentials,
      request.params['sampleId']!
    ).catch(handleError);
  }

  public static async createOneResult(
    this: void,
    request: Request
  ): Promise<unknown> {
    return LaboratoryResultsInteractor.createOneLaboratoryResult(
      request.auth.credentials,
      request.params['pseudonym']!,
      request.payload as LabResult
    ).catch(handleError);
  }

  public static async updateOneResult(
    this: void,
    request: Request
  ): Promise<unknown> {
    return LaboratoryResultsInteractor.updateOneLaboratoryResult(
      request.auth.credentials,
      request.params['pseudonym']!,
      request.params['resultId']!,
      request.payload as LabResult
    ).catch(handleError);
  }
}
