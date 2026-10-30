/*
 * SPDX-FileCopyrightText: 2024 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Boom } from '@hapi/boom';
import { StatusCodes } from 'http-status-codes';
import { Body, Controller, Path, Post, Route, Security, Tags } from 'tsoa';
import { StoreLabResultsService } from '../../services/storeLabResultsService';
import { SampleId } from '../../models/customTypes';
import { LabResult } from './dtos/labResult';
import { publicApiSecurity } from '@pia/lib-service-core';
import { UnreachableCaseError } from 'ts-essentials';

const securityScope = ['public-api-mdat-lab'];

@Route('public/studies/{studyName}/sample/{sampleId}')
@Tags('Samples')
export class SampleController extends Controller {
  @Security(publicApiSecurity, securityScope)
  @Post('result')
  public async postSample(
    @Path('studyName') _studyName: string, // is checked by auth
    @Path() sampleId: SampleId,
    @Body() labResult: LabResult
  ): Promise<void> {
    const convertDate = (dateString: string | undefined): Date | null =>
      dateString ? new Date(dateString) : null;

    const res = await StoreLabResultsService.store({
      id: sampleId,
      lab_observations: labResult.lab_observations.map((dto) => ({
        lab_result_id: sampleId,
        name_id: dto.name_id,
        name: dto.name,
        result_value: dto.result_value,
        comment: dto.comment,
        date_of_analysis: convertDate(dto.date_of_analysis),
        date_of_delivery: convertDate(dto.date_of_delivery),
        date_of_announcement: convertDate(dto.date_of_announcement),
        lab_name: dto.lab_name,
        material: dto.material,
        result_string: dto.result_string,
        unit: dto.unit,
        other_unit: dto.other_unit,
        kit_name: dto.kit_name,
      })),
      order_id: labResult.order_id,
      performing_doctor: labResult.performing_doctor,
    });

    switch (res) {
      case undefined:
        throw this.createBoom(
          new Error('An unknown error occurred'),
          StatusCodes.INTERNAL_SERVER_ERROR
        );
      case 'existing_sample_already_had_labresult':
      case 'unassigned_sample_already_had_labresult':
        throw this.createBoom(new Error(res), StatusCodes.CONFLICT);
      case 'imported_for_existing_sample':
      case 'imported_for_new_unassigned_sample':
        return;
      default:
        throw this.createBoom(
          new UnreachableCaseError(res),
          StatusCodes.INTERNAL_SERVER_ERROR
        );
    }
  }

  private createBoom(exception: Error, statusCode: StatusCodes): Boom<unknown> {
    return new Boom(exception.message, { statusCode });
  }
}
